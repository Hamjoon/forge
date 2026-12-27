/**
 * Comprehensive Mocha tests for the `ssh` module of `node-forge`.
 *
 * The module is imported directly from its source file:
 *   const ssh = require('node-forge/lib/ssh');
 *
 * The test suite validates:
 *   • publicKeyToOpenSSH (including the internal helpers _addStringToBuffer
 *     and _addBigIntegerToBuffer)
 *   • privateKeyToOpenSSH (both encrypted and unencrypted)
 *   • getPublicKeyFingerprint (default MD5, hex encoding with delimiter,
 *     binary encoding, and error handling for unknown encodings)
 *   • privateKeyToPutty (both encrypted and unencrypted, line counts,
 *     encryption algorithm header, and MAC verification)
 *
 * Only Node built‑in modules and `node-forge` are used.
 */

const assert = require('assert');
const forge = require('node-forge');
const ssh = require('node-forge/lib/ssh');

describe('node-forge ssh module', function () {
  // A small RSA key pair is generated once for all tests.
  // 512‑bit keys are fast enough for unit tests.
  let keyPair;

  before(function (done) {
    this.timeout(5000); // key generation may take a moment
    forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function (err, kp) {
      if (err) return done(err);
      keyPair = kp;
      done();
    });
  });

  /**
   * Helper: decode the Base64 part of an OpenSSH public key and return a Buffer.
   */
  function decodeOpenSshPublicKey(openSsh) {
    // format: "<type> <base64> <comment>"
    const parts = openSsh.split(' ');
    const b64 = parts[1];
    return forge.util.createBuffer(forge.util.decode64(b64));
  }

  /**
   * Helper: re‑implement the private helpers used inside the module.
   * They are copied verbatim from `lib/ssh.js` so that the tests can
   * build the same buffers for independent verification.
   */
  function _addStringToBuffer(buffer, val) {
    buffer.putInt32(val.length);
    buffer.putString(val);
  }

  function _addBigIntegerToBuffer(buffer, val) {
    let hexVal = val.toString(16);
    if (hexVal[0] >= '8') {
      hexVal = '00' + hexVal;
    }
    const bytes = forge.util.hexToBytes(hexVal);
    buffer.putInt32(bytes.length);
    buffer.putBytes(bytes);
  }

  function _sha1() {
    const sha = forge.md.sha1.create();
    for (let i = 0; i < arguments.length; ++i) {
      sha.update(arguments[i]);
    }
    return sha.digest();
  }

  describe('publicKeyToOpenSSH', function () {
    it('produces a correctly formatted OpenSSH public key', function () {
      const comment = 'test@example.com';
      const openSsh = ssh.publicKeyToOpenSSH(keyPair.publicKey, comment);

      // Must start with the correct type and contain the comment at the end.
      assert.ok(openSsh.startsWith('ssh-rsa '), 'Missing ssh-rsa prefix');
      assert.ok(openSsh.endsWith(` ${comment}`), 'Missing comment');

      // Decode the Base64 payload and verify its internal structure.
      const buf = decodeOpenSshPublicKey(openSsh);
      // The buffer should contain: string "ssh-rsa", mpint e, mpint n
      const typeLen = buf.getInt32();
      const typeStr = buf.getBytes(typeLen);
      assert.strictEqual(typeStr, 'ssh-rsa', 'Wrong key type inside payload');

      // e
      const eLen = buf.getInt32();
      const eBytes = buf.getBytes(eLen);
      const eFromBuf = new forge.jsbn.BigInteger(forge.util.bytesToHex(eBytes), 16);
      assert.strictEqual(eFromBuf.compareTo(keyPair.publicKey.e), 0, 'Exponent mismatch');

      // n
      const nLen = buf.getInt32();
      const nBytes = buf.getBytes(nLen);
      const nFromBuf = new forge.jsbn.BigInteger(forge.util.bytesToHex(nBytes), 16);
      assert.strictEqual(nFromBuf.compareTo(keyPair.publicKey.n), 0, 'Modulus mismatch');

      // No extra bytes should remain.
      assert.strictEqual(buf.length(), 0, 'Extra data after key components');
    });

    it('handles big integers that need a leading zero byte', function () {
      // Construct a fake key where the exponent's most‑significant byte >= 0x80.
      const bigExp = new forge.jsbn.BigInteger('FF', 16); // 0xFF => high bit set
      const fakeKey = {
        e: bigExp,
        n: keyPair.publicKey.n // reuse a normal modulus
      };
      const openSsh = ssh.publicKeyToOpenSSH(fakeKey, '');
      const buf = decodeOpenSshPublicKey(openSsh);

      // Skip the type string.
      const typeLen = buf.getInt32();
      buf.getBytes(typeLen);

      // Read exponent.
      const eLen = buf.getInt32();
      const eBytes = buf.getBytes(eLen);
      // Because the high bit is set, the implementation should have prefixed a 0x00.
      assert.strictEqual(eBytes.charCodeAt(0), 0x00, 'Missing leading zero for high‑bit exponent');
      // The remaining bytes should represent 0xFF.
      assert.strictEqual(eBytes.charCodeAt(1), 0xFF, 'Incorrect exponent bytes after leading zero');
    });
  });

  describe('privateKeyToOpenSSH', function () {
    it('returns an unencrypted PEM when no passphrase is supplied', function () {
      const pem = ssh.privateKeyToOpenSSH(keyPair.privateKey);
      assert.ok(pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'), 'Missing PEM header');
      assert.ok(pem.includes('END RSA PRIVATE KEY-----'), 'Missing PEM footer');
    });

    it('returns an encrypted PEM when a passphrase is supplied', function () {
      const passphrase = 's3cr3t';
      const encryptedPem = ssh.privateKeyToOpenSSH(keyPair.privateKey, passphrase);
      // Encrypted OpenSSH keys contain the word "ENCRYPTED" in the header.
      assert.ok(encryptedPem.startsWith('-----BEGIN RSA PRIVATE KEY ENCRYPTED-----'), 'Missing encrypted PEM header');
      assert.ok(encryptedPem.includes('END RSA PRIVATE KEY ENCRYPTED-----'), 'Missing encrypted PEM footer');
    });
  });

  describe('getPublicKeyFingerprint', function () {
    const key = keyPair.publicKey;

    it('produces an MD5 digest (default) as a ByteStringBuffer', function () {
      const fp = ssh.getPublicKeyFingerprint(key);
      // Default uses forge.md.md5 – the result should be a ByteStringBuffer.
      assert.ok(fp instanceof forge.util.ByteStringBuffer, 'Result is not a ByteStringBuffer');
      // Verify length: MD5 => 16 bytes.
      assert.strictEqual(fp.length(), 16, 'MD5 digest length should be 16 bytes');
    });

    it('produces a hex string when encoding is "hex"', function () {
      const fpHex = ssh.getPublicKeyFingerprint(key, {encoding: 'hex'});
      assert.strictEqual(typeof fpHex, 'string', 'Hex encoding should return a string');
      assert.strictEqual(fpHex.length, 32, 'Hex string length should be 32 characters (16 bytes * 2)');
    });

    it('produces a colon‑delimited hex string when delimiter is supplied', function () {
      const fpDelimited = ssh.getPublicKeyFingerprint(key, {encoding: 'hex', delimiter: ':'});
      // 16 bytes => 16 pairs separated by 15 colons => length = 16*2 + 15 = 47
      assert.strictEqual(fpDelimited.length, 47, 'Delimited hex length mismatch');
      assert.ok(fpDelimited.includes(':'), 'Delimiter ":" not found');
      // Verify that each group is exactly two hex characters.
      const groups = fpDelimited.split(':');
      groups.forEach(g => assert.strictEqual(g.length, 2, 'Each hex group must be two characters'));
    });

    it('produces raw binary when encoding is "binary"', function () {
      const fpBin = ssh.getPublicKeyFingerprint(key, {encoding: 'binary'});
      assert.strictEqual(typeof fpBin, 'string', 'Binary encoding should return a string');
      assert.strictEqual(fpBin.length, 16, 'Binary output should be 16 bytes');
    });

    it('throws an error for unknown encoding values', function () {
      assert.throws(() => {
        ssh.getPublicKeyFingerprint(key, {encoding: 'unknown'});
      }, /Unknown encoding "unknown"/);
    });
  });

  describe('privateKeyToPutty', function () {
    const key = keyPair.privateKey;
    const comment = 'unit-test';

    it('generates a valid unencrypted Putty PPK (no passphrase)', function () {
      const ppk = ssh.privateKeyToPutty(key, '', comment);

      // Header lines
      assert.ok(ppk.includes('PuTTY-User-Key-File-2: ssh-rsa'), 'Missing algorithm header');
      assert.ok(ppk.includes('Encryption: none'), 'Encryption should be "none" when no passphrase');
      assert.ok(ppk.includes(`Comment: ${comment}`), 'Comment line missing');

      // Public‑Lines count must be numeric and > 0
      const pubLinesMatch = ppk.match(/Public-Lines: (\d+)/);
      assert.ok(pubLinesMatch, 'Public-Lines line not found');
      const pubLines = parseInt(pubLinesMatch[1], 10);
      assert.ok(pubLines > 0, 'Public-Lines should be positive');

      // Private‑Lines count must be numeric and > 0
      const privLinesMatch = ppk.match(/Private-Lines: (\d+)/);
      assert.ok(privLinesMatch, 'Private-Lines line not found');
      const privLines = parseInt(privLinesMatch[1], 10);
      assert.ok(privLines > 0, 'Private-Lines should be positive');

      // MAC line should exist and be a 40‑character hex string (SHA‑1)
      const macMatch = ppk.match(/Private-MAC: ([a-f0-9]{40})/);
      assert.ok(macMatch, 'Private-MAC line missing or malformed');
    });

    it('generates a valid encrypted Putty PPK (with passphrase) and matches MAC calculation', function () {
      const passphrase = 'test-pass';
      const ppk = ssh.privateKeyToPutty(key, passphrase, comment);

      // Encryption header should indicate aes256-cbc
      assert.ok(ppk.includes('Encryption: aes256-cbc'), 'Encryption header should be aes256-cbc');

      // Extract the MAC from the output
      const macMatch = ppk.match(/Private-MAC: ([a-f0-9]{40})/);
      assert.ok(macMatch, 'Private-MAC line missing');
      const macFromPpk = macMatch[1];

      // Re‑compute the MAC using the same algorithm as the source.
      // Build the same buffers as in ssh.privateKeyToPutty.
      const algorithm = 'ssh-rsa';
      const encryptionAlgorithm = 'aes256-cbc';
      const pubbuffer = forge.util.createBuffer();
      _addStringToBuffer(pubbuffer, algorithm);
      _addBigIntegerToBuffer(pubbuffer, key.e);
      _addBigIntegerToBuffer(pubbuffer, key.n);

      // Private buffer (unencrypted) – same steps as the source before encryption.
      const privbuffer = forge.util.createBuffer();
      _addBigIntegerToBuffer(privbuffer, key.d);
      _addBigIntegerToBuffer(privbuffer, key.p);
      _addBigIntegerToBuffer(privbuffer, key.q);
      _addBigIntegerToBuffer(privbuffer, key.qInv);

      // MAC key derived from SHA‑1
      const mackey = _sha1('putty-private-key-file-mac-key', passphrase);

      const macbuffer = forge.util.createBuffer();
      _addStringToBuffer(macbuffer, algorithm);
      _addStringToBuffer(macbuffer, encryptionAlgorithm);
      _addStringToBuffer(macbuffer, comment);
      macbuffer.putInt32(pubbuffer.length());
      macbuffer.putBuffer(pubbuffer);
      macbuffer.putInt32(privbuffer.length());
      macbuffer.putBuffer(privbuffer);

      const hmac = forge.hmac.create();
      hmac.start('sha1', mackey);
      hmac.update(macbuffer.bytes());
      const expectedMac = hmac.digest().toHex();

      assert.strictEqual(macFromPpk, expectedMac, 'Computed MAC does not match MAC in PPK');
    });
  });
});
