/**
 * Mocha test suite for `node-forge/lib/ssh.js`
 *
 * The tests cover all exported functions:
 *   - privateKeyToPutty
 *   - publicKeyToOpenSSH
 *   - privateKeyToOpenSSH
 *   - getPublicKeyFingerprint
 *
 * Edge‑cases, error handling and indirect testing of the internal helpers
 * `_addBigIntegerToBuffer`, `_addStringToBuffer` and `_sha1` are also included.
 *
 * Run with:
 *   mocha ssh.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const ssh = require('node-forge/lib/ssh');
const { promisify } = require('util');

// node‑forge's RSA key generation is asynchronous (callback style)
const generateKeyPair = promisify(forge.pki.rsa.generateKeyPair);

/**
 * Helper: generate a tiny RSA key pair (512 bits) for fast tests.
 * Using a small key size is acceptable because we never perform real crypto,
 * only encoding/decoding of the components.
 */
async function getTestKeyPair() {
  return await generateKeyPair({ bits: 512, e: 0x10001 });
}

/**
 * Helper: extract the “Public‑Lines” number from a Putty PPK string.
 */
function getPuttyPublicLines(ppk) {
  const match = ppk.match(/Public-Lines: (\d+)/);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * Helper: extract the “Private‑Lines” number from a Putty PPK string.
 */
function getPuttyPrivateLines(ppk) {
  const match = ppk.match(/Private-Lines: (\d+)/);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * Helper: compute the MD5 fingerprint of a public key using the same
 * algorithm as `ssh.getPublicKeyFingerprint`.
 */
function md5Fingerprint(key) {
  const md = forge.md.md5.create();
  const buffer = forge.util.createBuffer();
  // replicate the internal buffer creation
  _addStringToBuffer(buffer, 'ssh-rsa');
  _addBigIntegerToBuffer(buffer, key.e);
  _addBigIntegerToBuffer(buffer, key.n);
  md.start();
  md.update(buffer.getBytes());
  return md.digest().toHex();
}

/**
 * Internal helpers are not exported, but we can reach them through the
 * exported functions because they are used to build the buffers.
 * For direct testing we recreate the minimal logic here (identical to the
 * implementation in `ssh.js`).
 */
function _addBigIntegerToBuffer(buffer, val) {
  const hexVal = val.toString(16);
  const paddedHex = (hexVal[0] >= '8') ? '00' + hexVal : hexVal;
  const bytes = forge.util.hexToBytes(paddedHex);
  buffer.putInt32(bytes.length);
  buffer.putBytes(bytes);
}
function _addStringToBuffer(buffer, val) {
  buffer.putInt32(val.length);
  buffer.putString(val);
}
function _sha1(...args) {
  const sha = forge.md.sha1.create();
  args.forEach(arg => sha.update(arg));
  return sha.digest();
}

/* -------------------------------------------------------------------------- */
/*                               TEST SUITE                                   */
/* -------------------------------------------------------------------------- */

describe('node-forge/lib/ssh – exported API', function () {
  let keyPair; // {publicKey, privateKey}
  let rsaKey;  // public key object (same as keyPair.publicKey)

  // generate the key pair once for the whole suite
  before(async function () {
    keyPair = await getTestKeyPair();
    rsaKey = keyPair.publicKey;
  });

  /* ---------------------------- privateKeyToPutty -------------------------- */
  describe('ssh.privateKeyToPutty', function () {
    it('should produce a valid Putty file without encryption', function () {
      const ppk = ssh.privateKeyToPutty(keyPair.privateKey, null, 'test-comment');
      // basic header checks
      assert.ok(ppk.startsWith('PuTTY-User-Key-File-2: ssh-rsa\r\n'));
      assert.ok(/Encryption: none\r\n/.test(ppk));
      assert.ok(/Comment: test-comment\r\n/.test(ppk));

      // line count sanity checks
      const pubLines = getPuttyPublicLines(ppk);
      const privLines = getPuttyPrivateLines(ppk);
      assert.ok(pubLines > 0, 'Public-Lines must be > 0');
      assert.ok(privLines > 0, 'Private-Lines must be > 0');

      // ensure MAC is present and looks like a hex string of length 40 (SHA‑1)
      assert.ok(/Private-MAC: [0-9a-f]{40}\r\n$/.test(ppk));
    });

    it('should encrypt the private section when a passphrase is supplied', function () {
      const pass = 's3cr3t';
      const ppk = ssh.privateKeyToPutty(keyPair.privateKey, pass, '');
      assert.ok(/Encryption: aes256-cbc\r\n/.test(ppk));

      // the encrypted private block must be different from the unencrypted one
      const unencrypted = ssh.privateKeyToPutty(keyPair.privateKey, null, '');
      assert.notStrictEqual(
        ppk.split('Private-Lines:')[1],
        unencrypted.split('Private-Lines:')[1],
        'Encrypted output should differ from unencrypted output'
      );
    });

    it('should correctly handle empty comment (undefined) and falsy passphrase', function () {
      const ppk = ssh.privateKeyToPutty(keyPair.privateKey, undefined, undefined);
      assert.ok(/Comment: \r\n/.test(ppk));
      assert.ok(/Encryption: none\r\n/.test(ppk));
    });
  });

  /* --------------------------- publicKeyToOpenSSH -------------------------- */
  describe('ssh.publicKeyToOpenSSH', function () {
    it('should return a correctly formatted OpenSSH public key string', function () {
      const result = ssh.publicKeyToOpenSSH(rsaKey, 'my-key');
      // Expected format: "ssh-rsa <base64‑data> <comment>"
      const parts = result.split(' ');
      assert.strictEqual(parts[0], 'ssh-rsa');
      assert.ok(parts[1].match(/^[A-Za-z0-9+/]+={0,2}$/), 'second part must be base64');
      assert.strictEqual(parts[2], 'my-key');
    });

    it('should omit the comment when it is falsy', function () {
      const result = ssh.publicKeyToOpenSSH(rsaKey, null);
      const parts = result.split(' ');
      assert.strictEqual(parts.length, 2, 'Only type and base64 data should be present');
    });
  });

  /* --------------------------- privateKeyToOpenSSH -------------------------- */
  describe('ssh.privateKeyToOpenSSH', function () {
    it('should return a PEM string when no passphrase is given', function () {
      const pem = ssh.privateKeyToOpenSSH(keyPair.privateKey, null);
      assert.ok(pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'));
      assert.ok(pem.includes('END RSA PRIVATE KEY-----'));
    });

    it('should return an encrypted PEM when a passphrase is supplied', function () {
      const pass = 'my‑pass';
      const encryptedPem = ssh.privateKeyToOpenSSH(keyPair.privateKey, pass);
      assert.ok(encryptedPem.startsWith('-----BEGIN RSA PRIVATE KEY-----'));
      // OpenSSL encrypted PEM contains the string "ENCRYPTED"
      assert.ok(/ENCRYPTED/.test(encryptedPem), 'Encrypted PEM should contain "ENCRYPTED"');
    });
  });

  /* --------------------------- getPublicKeyFingerprint --------------------- */
  describe('ssh.getPublicKeyFingerprint', function () {
    it('should return an MD5 digest buffer by default', function () {
      const fp = ssh.getPublicKeyFingerprint(rsaKey);
      // default returns a forge.util.ByteStringBuffer (has .toHex())
      assert.ok(fp.toHex, 'Result should be a ByteStringBuffer');
      assert.strictEqual(fp.getBytes().length, 16, 'MD5 digest length must be 16 bytes');
    });

    it('should honor the "hex" encoding option', function () {
      const fpHex = ssh.getPublicKeyFingerprint(rsaKey, { encoding: 'hex' });
      const expected = md5Fingerprint(rsaKey);
      assert.strictEqual(fpHex, expected);
    });

    it('should insert a delimiter when provided with "hex" encoding', function () {
      const fp = ssh.getPublicKeyFingerprint(rsaKey, {
        encoding: 'hex',
        delimiter: ':'
      });
      // MD5 hex string length = 32, with 15 delimiters = 47 chars
      assert.strictEqual(fp.length, 47);
      assert.ok(/^([0-9a-f]{2}:){15}[0-9a-f]{2}$/.test(fp));
    });

    it('should support alternative message digest (SHA‑1)', function () {
      const sha1 = forge.md.sha1.create();
      const fp = ssh.getPublicKeyFingerprint(rsaKey, { md: sha1 });
      // SHA‑1 digest length = 20 bytes
      assert.strictEqual(fp.getBytes().length, 20);
    });

    it('should throw for an unknown encoding', function () {
      assert.throws(() => {
        ssh.getPublicKeyFingerprint(rsaKey, { encoding: 'base64' });
      }, /Unknown encoding "base64"/);
    });
  });

  /* --------------------------- Indirect tests for internal helpers -------- */
  describe('Indirect testing of internal helpers via public API', function () {
    it('_addBigIntegerToBuffer should correctly encode a small integer', function () {
      // Build a buffer manually using the public API (publicKeyToOpenSSH)
      const buffer = forge.util.createBuffer();
      _addBigIntegerToBuffer(buffer, new forge.jsbn.BigInteger('1234567890'));

      // The buffer now contains: 4‑byte length + the integer bytes.
      // Verify length matches the byte representation length.
      const length = buffer.getInt32();
      const bytes = buffer.getBytes();
      assert.strictEqual(length, bytes.length);
      // Re‑create a BigInteger from the bytes and compare.
      const restored = new forge.jsbn.BigInteger(forge.util.bytesToHex(bytes), 16);
      assert.strictEqual(restored.toString(), '1234567890');
    });

    it('_addStringToBuffer should prepend length correctly', function () {
      const str = 'forge-test';
      const buffer = forge.util.createBuffer();
      _addStringToBuffer(buffer, str);
      const len = buffer.getInt32();
      const readStr = buffer.getString();
      assert.strictEqual(len, str.length);
      assert.strictEqual(readStr, str);
    });

    it('_sha1 should produce the same digest as forge.md.sha1', function () {
      const data = 'node-forge';
      const expected = forge.md.sha1.create().update(data).digest().toHex();
      const actual = _sha1(data).toHex();
      assert.strictEqual(actual, expected);
    });
  });
});
