/**
 * Mocha test suite for node-forge/lib/ssh.js
 *
 * The tests cover:
 *   - ssh.privateKeyToPutty (with and without passphrase)
 *   - ssh.publicKeyToOpenSSH
 *   - ssh.privateKeyToOpenSSH (with and without passphrase)
 *   - ssh.getPublicKeyFingerprint (various options)
 *
 * Internal helpers (_addStringToBuffer, _addBigIntegerToBuffer, _sha1)
 * are exercised indirectly via the exported functions.
 */

const assert = require('assert');
const forge = require('node-forge');
const ssh = require('node-forge/lib/ssh');

// -----------------------------------------------------------------------------
// Helper functions (replicas of the private helpers in lib/ssh.js)
// These are used only for verification inside the tests.
function _addStringToBuffer(buffer, val) {
  buffer.putInt32(val.length);
  buffer.putString(val);
}
function _addBigIntegerToBuffer(buffer, val) {
  const hexVal = val.toString(16);
  const paddedHex = (hexVal[0] >= '8') ? '00' + hexVal : hexVal;
  const bytes = forge.util.hexToBytes(paddedHex);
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

// -----------------------------------------------------------------------------
// Generate a small RSA key pair for testing (speed matters)
let keyPair;
before(function (done) {
  // 512 bits is enough for testing and fast
  forge.pki.rsa.generateKeyPair({bits: 512, workers: 2}, function (err, kp) {
    if (err) return done(err);
    keyPair = kp;
    done();
  });
});

describe('ssh module', function () {
  // -------------------------------------------------------------------------
  describe('privateKeyToPutty (no passphrase)', function () {
    let ppk;
    before(function () {
      ppk = ssh.privateKeyToPutty(keyPair.privateKey, null, 'test-comment');
    });

    it('should contain correct header lines', function () {
      const lines = ppk.split('\r\n');
      assert.strictEqual(lines[0], 'PuTTY-User-Key-File-2: ssh-rsa');
      assert.strictEqual(lines[1], 'Encryption: none');
      assert.strictEqual(lines[2], 'Comment: test-comment');
    });

    it('should correctly encode the public key and report line count', function () {
      const pubLinesHeader = ppk.match(/Public-Lines: (\d+)/);
      assert(pubLinesHeader, 'Public-Lines header missing');
      const expectedCount = parseInt(pubLinesHeader[1], 10);
      const pubSection = ppk.split('Public-Lines: ')[1].split('\r\n')[1];
      const pubBase64 = pubSection.replace(/\r?\n/g, '');
      const actualLines = pubBase64.match(/.{1,64}/g).length;
      assert.strictEqual(actualLines, expectedCount);
    });

    it('should correctly encode the private key and report line count', function () {
      const privLinesHeader = ppk.match(/Private-Lines: (\d+)/);
      assert(privLinesHeader, 'Private-Lines header missing');
      const expectedCount = parseInt(privLinesHeader[1], 10);
      const privSection = ppk.split('Private-Lines: ')[1].split('\r\n')[1];
      const privBase64 = privSection.replace(/\r?\n/g, '');
      const actualLines = privBase64.match(/.{1,64}/g).length;
      assert.strictEqual(actualLines, expectedCount);
    });

    it('should compute a correct MAC (SHA-1 HMAC)', function () {
      // Re‑create the MAC exactly as the implementation does
      const algorithm = 'ssh-rsa';
      const encryptionAlgorithm = 'none';
      const comment = 'test-comment';

      // Public buffer
      const pubBuf = forge.util.createBuffer();
      _addStringToBuffer(pubBuf, algorithm);
      _addBigIntegerToBuffer(pubBuf, keyPair.privateKey.e);
      _addBigIntegerToBuffer(pubBuf, keyPair.privateKey.n);

      // Private buffer (unencrypted)
      const privBuf = forge.util.createBuffer();
      _addBigIntegerToBuffer(privBuf, keyPair.privateKey.d);
      _addBigIntegerToBuffer(privBuf, keyPair.privateKey.p);
      _addBigIntegerToBuffer(privBuf, keyPair.privateKey.q);
      _addBigIntegerToBuffer(privBuf, keyPair.privateKey.qInv);

      // MAC key
      const macKey = _sha1('putty-private-key-file-mac-key', '');

      // Build MAC buffer
      const macBuf = forge.util.createBuffer();
      _addStringToBuffer(macBuf, algorithm);
      _addStringToBuffer(macBuf, encryptionAlgorithm);
      _addStringToBuffer(macBuf, comment);
      macBuf.putInt32(pubBuf.length());
      macBuf.putBuffer(pubBuf);
      macBuf.putInt32(privBuf.length());
      macBuf.putBuffer(privBuf);

      const hmac = forge.hmac.create();
      hmac.start('sha1', macKey);
      hmac.update(macBuf.bytes());

      const expectedMacHex = hmac.digest().toHex();

      // Extract MAC from the generated PPK
      const macLine = ppk.match(/Private-MAC: ([0-9a-f]{40})/i);
      assert(macLine, 'MAC line not found');
      const actualMacHex = macLine[1].toLowerCase();

      assert.strictEqual(actualMacHex, expectedMacHex);
    });
  });

  // -------------------------------------------------------------------------
  describe('privateKeyToPutty (with passphrase)', function () {
    let ppk;
    const passphrase = 's3cr3t';
    before(function () {
      ppk = ssh.privateKeyToPutty(keyPair.privateKey, passphrase, 'with-pass');
    });

    it('should indicate AES encryption', function () {
      const lines = ppk.split('\r\n');
      assert.strictEqual(lines[1], 'Encryption: aes256-cbc');
    });

    it('should produce a Private-MAC that differs from the no‑passphrase case', function () {
      const macLine = ppk.match(/Private-MAC: ([0-9a-f]{40})/i);
      assert(macLine, 'MAC line not found');
      const macHex = macLine[1];
      // Compute MAC for the same key without a passphrase for comparison
      const ppkNoPass = ssh.privateKeyToPutty(keyPair.privateKey, null, 'with-pass');
      const macNoPass = ppkNoPass.match(/Private-MAC: ([0-9a-f]{40})/i)[1];
      assert.notStrictEqual(macHex, macNoPass, 'MAC should differ when passphrase is used');
    });

    it('should produce a private key block that is base64‑encoded and differs from the clear text block', function () {
      const privBase64 = ppk.split('Private-Lines: ')[1].split('\r\n')[1];
      // Decode and ensure it is not the raw unencrypted private components
      const decoded = forge.util.decode64(privBase64);
      // The raw unencrypted private key (without padding) would contain the
      // first few bytes of d (which start with 0x00 if the most‑significant bit is set)
      // We simply assert that the decoded bytes are not the same as the
      // unencrypted buffer we build manually.
      const privBuf = forge.util.createBuffer();
      _addBigIntegerToBuffer(privBuf, keyPair.privateKey.d);
      _addBigIntegerToBuffer(privBuf, keyPair.privateKey.p);
      _addBigIntegerToBuffer(privBuf, keyPair.privateKey.q);
      _addBigIntegerToBuffer(privBuf, keyPair.privateKey.qInv);
      const raw = privBuf.bytes();
      assert.notStrictEqual(decoded, raw, 'Encrypted private block should differ from raw block');
    });
  });

  // -------------------------------------------------------------------------
  describe('publicKeyToOpenSSH', function () {
    it('should produce a correctly formatted OpenSSH public key', function () {
      const comment = 'my-comment';
      const pub = ssh.publicKeyToOpenSSH(keyPair.publicKey, comment);
      const parts = pub.split(' ');
      assert.strictEqual(parts[0], 'ssh-rsa');
      assert.strictEqual(parts[2], comment);

      const b64 = parts[1];
      const decoded = forge.util.decode64(b64);
      const buffer = forge.util.createBuffer(decoded);

      // Verify the buffer contents match the expected structure
      const type = buffer.getInt32(); // length of "ssh-rsa"
      const typeStr = buffer.getBytes(type);
      assert.strictEqual(typeStr, 'ssh-rsa');

      // e
      const eLen = buffer.getInt32();
      const eBytes = buffer.getBytes(eLen);
      const e = new forge.jsbn.BigInteger(forge.util.bytesToHex(eBytes), 16);
      assert(e.equals(keyPair.publicKey.e));

      // n
      const nLen = buffer.getInt32();
      const nBytes = buffer.getBytes(nLen);
      const n = new forge.jsbn.BigInteger(forge.util.bytesToHex(nBytes), 16);
      assert(n.equals(keyPair.publicKey.n));
    });

    it('should work with an empty comment', function () {
      const pub = ssh.publicKeyToOpenSSH(keyPair.publicKey);
      const parts = pub.split(' ');
      assert.strictEqual(parts[0], 'ssh-rsa');
      // When comment is omitted, the third part may be undefined or empty string.
      // The implementation always adds a trailing space, so parts[2] should be ''.
      assert.strictEqual(parts[2] || '', '');
    });
  });

  // -------------------------------------------------------------------------
  describe('privateKeyToOpenSSH', function () {
    it('without passphrase should return a PEM string', function () {
      const pem = ssh.privateKeyToOpenSSH(keyPair.privateKey);
      assert(pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'), 'PEM header missing');
      assert(pem.includes('-----END RSA PRIVATE KEY-----'), 'PEM footer missing');
    });

    it('with passphrase should return an encrypted PEM', function () {
      const pass = 'my-pass';
      const encryptedPem = ssh.privateKeyToOpenSSH(keyPair.privateKey, pass);
      assert(encryptedPem.startsWith('-----BEGIN RSA PRIVATE KEY-----'), 'Encrypted PEM header missing');
      assert(encryptedPem.includes('ENCRYPTED'), 'Encrypted PEM should contain "ENCRYPTED"');
    });
  });

  // -------------------------------------------------------------------------
  describe('getPublicKeyFingerprint', function () {
    let buffer; // the raw buffer used by fingerprint calculations
    before(function () {
      // Build the same buffer that the implementation uses
      buffer = forge.util.createBuffer();
      _addStringToBuffer(buffer, 'ssh-rsa');
      _addBigIntegerToBuffer(buffer, keyPair.publicKey.e);
      _addBigIntegerToBuffer(buffer, keyPair.publicKey.n);
    });

    it('default (MD5) should return a ByteStringBuffer with correct digest', function () {
      const fp = ssh.getPublicKeyFingerprint(keyPair.publicKey);
      const md = forge.md.md5.create();
      md.start();
      md.update(buffer.getBytes());
      const expected = md.digest();
      assert.strictEqual(fp.toHex(), expected.toHex());
    });

    it('hex encoding with delimiter should format correctly', function () {
      const fpHex = ssh.getPublicKeyFingerprint(keyPair.publicKey, {
        encoding: 'hex',
        delimiter: ':'
      });
      const md = forge.md.md5.create();
      md.start();
      md.update(buffer.getBytes());
      const expectedHex = md.digest().toHex().match(/.{2}/g).join(':');
      assert.strictEqual(fpHex, expectedHex);
    });

    it('binary encoding should return raw bytes', function () {
      const fpBin = ssh.getPublicKeyFingerprint(keyPair.publicKey, {
        encoding: 'binary'
      });
      const md = forge.md.md5.create();
      md.start();
      md.update(buffer.getBytes());
      const expectedBytes = md.digest().getBytes();
      assert.strictEqual(fpBin, expectedBytes);
    });

    it('unknown encoding should throw', function () {
      assert.throws(() => {
        ssh.getPublicKeyFingerprint(keyPair.publicKey, {encoding: 'unknown'});
      }, /Unknown encoding "unknown"/);
    });

    it('custom message digest (SHA-1) should be respected', function () {
      const sha1 = forge.md.sha1.create();
      const fp = ssh.getPublicKeyFingerprint(keyPair.publicKey, {md: sha1});
      // Compute expected SHA-1 ourselves
      const md = forge.md.sha1.create();
      md.start();
      md.update(buffer.getBytes());
      const expected = md.digest();
      assert.strictEqual(fp.toHex(), expected.toHex());
    });
  });
});
