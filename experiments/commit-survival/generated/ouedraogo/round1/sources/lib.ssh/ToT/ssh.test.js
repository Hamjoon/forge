/**
 * Mocha tests for lib/ssh.js (node-forge)
 *
 * The tests cover all exported functions and indirectly verify the
 * internal helpers `_addBigIntegerToBuffer`, `_addStringToBuffer`, and `_sha1`.
 *
 * Run with:
 *   mocha ssh.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const ssh = require('node-forge/lib/ssh');

describe('node-forge SSH module', function () {
  // A small RSA key pair (512‑bit) – sufficient for deterministic tests.
  let keypair = null;

  // Generate the key pair once before the suite runs.
  before(function (done) {
    this.timeout(5000); // key generation can be a little slow
    forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function (err, kp) {
      if (err) return done(err);
      keypair = kp;
      done();
    });
  });

  /**
   * Helper – builds a buffer exactly like the privateKeyToPutty implementation
   * (used for MAC verification).
   */
  function buildMacBuffer(algorithm, encAlg, comment, pubBuf, privBuf) {
    const buf = forge.util.createBuffer();
    // _addStringToBuffer(buf, algorithm);
    buf.putInt32(algorithm.length);
    buf.putString(algorithm);
    // _addStringToBuffer(buf, encAlg);
    buf.putInt32(encAlg.length);
    buf.putString(encAlg);
    // _addStringToBuffer(buf, comment);
    buf.putInt32(comment.length);
    buf.putString(comment);
    buf.putInt32(pubBuf.length());
    buf.putBuffer(pubBuf);
    buf.putInt32(privBuf.length());
    buf.putBuffer(privBuf);
    return buf;
  }

  /**
   * Helper – computes the SHA‑1 digest of concatenated arguments.
   * Mirrors the private `_sha1` implementation.
   */
  function sha1Digest(...args) {
    const sha = forge.md.sha1.create();
    args.forEach(arg => sha.update(arg));
    return sha.digest();
  }

  describe('privateKeyToPutty', function () {
    it('should produce an unencrypted PPK when passphrase is falsy', function () {
      const ppk = ssh.privateKeyToPutty(keypair.privateKey, '', 'test-comment');

      // Basic header checks
      assert.ok(ppk.startsWith('PuTTY-User-Key-File-2: ssh-rsa\r\n'));
      assert.ok(ppk.includes('Encryption: none\r\n'));
      assert.ok(ppk.includes('Comment: test-comment\r\n'));

      // Public‑Lines count must be a positive integer
      const pubLinesMatch = ppk.match(/Public-Lines: (\d+)\r\n/);
      assert.ok(pubLinesMatch, 'Public‑Lines header missing');
      const pubLines = parseInt(pubLinesMatch[1], 10);
      assert.ok(pubLines > 0, 'Public‑Lines should be > 0');

      // Private‑Lines count must be a positive integer
      const privLinesMatch = ppk.match(/Private-Lines: (\d+)\r\n/);
      assert.ok(privLinesMatch, 'Private-Lines header missing');
      const privLines = parseInt(privLinesMatch[1], 10);
      assert.ok(privLines > 0, 'Private‑Lines should be > 0');

      // MAC must be present and be a 40‑character hex string (SHA‑1)
      const macMatch = ppk.match(/Private-MAC: ([a-f0-9]{40})\r\n/);
      assert.ok(macMatch, 'Private-MAC header missing');

      // Verify MAC independently
      const algorithm = 'ssh-rsa';
      const encryptionAlgorithm = 'none';
      const comment = 'test-comment';

      // Re‑create the public buffer (same steps as the implementation)
      const pubBuf = forge.util.createBuffer();
      // _addStringToBuffer(pubBuf, algorithm);
      pubBuf.putInt32(algorithm.length);
      pubBuf.putString(algorithm);
      // _addBigIntegerToBuffer(pubBuf, keypair.privateKey.e);
      (function _addBigIntegerToBuffer(buffer, val) {
        let hexVal = val.toString(16);
        if (hexVal[0] >= '8') hexVal = '00' + hexVal;
        const bytes = forge.util.hexToBytes(hexVal);
        buffer.putInt32(bytes.length);
        buffer.putBytes(bytes);
      })(pubBuf, keypair.privateKey.e);
      // _addBigIntegerToBuffer(pubBuf, keypair.privateKey.n);
      (function _addBigIntegerToBuffer(buffer, val) {
        let hexVal = val.toString(16);
        if (hexVal[0] >= '8') hexVal = '00' + hexVal;
        const bytes = forge.util.hexToBytes(hexVal);
        buffer.putInt32(bytes.length);
        buffer.putBytes(bytes);
      })(pubBuf, keypair.privateKey.n);

      // Re‑create the private buffer (unencrypted)
      const privBuf = forge.util.createBuffer();
      (function _addBigIntegerToBuffer(buffer, val) {
        let hexVal = val.toString(16);
        if (hexVal[0] >= '8') hexVal = '00' + hexVal;
        const bytes = forge.util.hexToBytes(hexVal);
        buffer.putInt32(bytes.length);
        buffer.putBytes(bytes);
      })(privBuf, keypair.privateKey.d);
      (function _addBigIntegerToBuffer(buffer, val) {
        let hexVal = val.toString(16);
        if (hexVal[0] >= '8') hexVal = '00' + hexVal;
        const bytes = forge.util.hexToBytes(hexVal);
        buffer.putInt32(bytes.length);
        buffer.putBytes(bytes);
      })(privBuf, keypair.privateKey.p);
      (function _addBigIntegerToBuffer(buffer, val) {
        let hexVal = val.toString(16);
        if (hexVal[0] >= '8') hexVal = '00' + hexVal;
        const bytes = forge.util.hexToBytes(hexVal);
        buffer.putInt32(bytes.length);
        buffer.putBytes(bytes);
      })(privBuf, keypair.privateKey.q);
      (function _addBigIntegerToBuffer(buffer, val) {
        let hexVal = val.toString(16);
        if (hexVal[0] >= '8') hexVal = '00' + hexVal;
        const bytes = forge.util.hexToBytes(hexVal);
        buffer.putInt32(bytes.length);
        buffer.putBytes(bytes);
      })(privBuf, keypair.privateKey.qInv);

      // Compute MAC key
      const macKey = sha1Digest('putty-private-key-file-mac-key', '');

      // Build MAC buffer and compute HMAC
      const macBuffer = buildMacBuffer(
        algorithm,
        encryptionAlgorithm,
        comment,
        pubBuf,
        privBuf
      );
      const hmac = forge.hmac.create();
      hmac.start('sha1', macKey);
      hmac.update(macBuffer.bytes());
      const expectedMac = hmac.digest().toHex();

      assert.strictEqual(macMatch[1], expectedMac, 'MAC does not match expected value');
    });

    it('should encrypt the private part when a passphrase is supplied', function () {
      const passphrase = 's3cr3t!';
      const ppk = ssh.privateKeyToPutty(keypair.privateKey, passphrase, '');

      // Encryption line must be aes256-cbc
      assert.ok(ppk.includes('Encryption: aes256-cbc\r\n'));

      // Private‑Lines count must be > 0
      const privLinesMatch = ppk.match(/Private-Lines: (\d+)\r\n/);
      assert.ok(privLinesMatch, 'Private-Lines header missing');
      const privLines = parseInt(privLinesMatch[1], 10);
      assert.ok(privLines > 0, 'Encrypted Private‑Lines should be > 0');

      // The encrypted data must differ from the unencrypted version.
      const unencrypted = ssh.privateKeyToPutty(keypair.privateKey, '', '');
      const unencPrivMatch = unencrypted.match(/Private-Lines: \d+\r\n([\s\S]*?)\r\nPrivate-MAC:/);
      const encPrivMatch = ppk.match(/Private-Lines: \d+\r\n([\s\S]*?)\r\nPrivate-MAC:/);
      assert.ok(unencPrivMatch && encPrivMatch, 'Could not extract private sections');
      const unencPriv = unencPrivMatch[1].replace(/\r\n/g, '');
      const encPriv = encPrivMatch[1].replace(/\r\n/g, '');
      assert.notStrictEqual(unencPriv, encPriv, 'Encrypted private data should differ from unencrypted');
    });
  });

  describe('publicKeyToOpenSSH', function () {
    it('should format the key correctly without a comment', function () {
      const result = ssh.publicKeyToOpenSSH(keypair.publicKey);
      assert.ok(result.startsWith('ssh-rsa '), 'Result must start with "ssh-rsa "');
      const parts = result.split(' ');
      assert.strictEqual(parts.length, 3, 'Result must have three parts (type, base64, comment)');
      assert.strictEqual(parts[0], 'ssh-rsa');
      assert.strictEqual(parts[2], '', 'Comment should be empty string');

      // Decode the base64 and verify the buffer structure
      const decoded = forge.util.decode64(parts[1]);
      const buf = forge.util.createBuffer(decoded);
      // read type string
      const typeLen = buf.getInt32();
      const typeStr = buf.getBytes(typeLen);
      assert.strictEqual(typeStr, 'ssh-rsa');

      // read e
      const eLen = buf.getInt32();
      const eBytes = buf.getBytes(eLen);
      const eVal = new forge.jsbn.BigInteger(forge.util.bytesToHex(eBytes), 16);
      assert.strictEqual(eVal.compareTo(keypair.publicKey.e), 0);

      // read n
      const nLen = buf.getInt32();
      const nBytes = buf.getBytes(nLen);
      const nVal = new forge.jsbn.BigInteger(forge.util.bytesToHex(nBytes), 16);
      assert.strictEqual(nVal.compareTo(keypair.publicKey.n), 0);
    });

    it('should include a comment when provided', function () {
      const comment = 'my‑ssh‑key';
      const result = ssh.publicKeyToOpenSSH(keypair.publicKey, comment);
      const parts = result.split(' ');
      assert.strictEqual(parts[2], comment);
    });
  });

  describe('privateKeyToOpenSSH', function () {
    it('should return a PEM when no passphrase is given', function () {
      const pem = ssh.privateKeyToOpenSSH(keypair.privateKey);
      assert.ok(pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'), 'PEM header missing');
      assert.ok(pem.includes('-----END RSA PRIVATE KEY-----'), 'PEM footer missing');
    });

    it('should return an encrypted PEM when a passphrase is supplied', function () {
      const pass = 'letmein';
      const pem = ssh.privateKeyToOpenSSH(keypair.privateKey, pass);
      // Encrypted PEMs contain the word "ENCRYPTED"
      assert.ok(pem.includes('ENCRYPTED'), 'Encrypted PEM should contain "ENCRYPTED"');
      // Verify that the PEM can be decrypted back to the original key
      const decryptedKey = forge.pki.decryptRsaPrivateKey(pem, pass);
      assert.ok(decryptedKey, 'Decryption of encrypted PEM failed');
      assert.strictEqual(decryptedKey.n.compareTo(keypair.privateKey.n), 0);
    });
  });

  describe('getPublicKeyFingerprint', function () {
    const key = keypair.publicKey;

    it('should return an MD5 digest by default (as a ByteBuffer)', function () {
      const fp = ssh.getPublicKeyFingerprint(key);
      // Default uses md5, which yields 16‑byte digest
      assert.strictEqual(fp.length(), 16);
      // Verify that the hex representation matches manual MD5
      const md5 = forge.md.md5.create();
      const buf = forge.util.createBuffer();
      // replicate buffer construction
      buf.putInt32('ssh-rsa'.length);
      buf.putString('ssh-rsa');
      (function _addBigIntegerToBuffer(buffer, val) {
        let hexVal = val.toString(16);
        if (hexVal[0] >= '8') hexVal = '00' + hexVal;
        const bytes = forge.util.hexToBytes(hexVal);
        buffer.putInt32(bytes.length);
        buffer.putBytes(bytes);
      })(buf, key.e);
      (function _addBigIntegerToBuffer(buffer, val) {
        let hexVal = val.toString(16);
        if (hexVal[0] >= '8') hexVal = '00' + hexVal;
        const bytes = forge.util.hexToBytes(hexVal);
        buffer.putInt32(bytes.length);
        buffer.putBytes(bytes);
      })(buf, key.n);
      md5.start();
      md5.update(buf.getBytes());
      const expectedHex = md5.digest().toHex();
      assert.strictEqual(fp.toHex(), expectedHex);
    });

    it('should output a hex string with optional delimiter', function () {
      const fpHex = ssh.getPublicKeyFingerprint(key, {encoding: 'hex'});
      assert.strictEqual(typeof fpHex, 'string');
      assert.strictEqual(fpHex.length, 40); // 20 bytes * 2 chars

      const fpDelimited = ssh.getPublicKeyFingerprint(key, {
        encoding: 'hex',
        delimiter: ':'
      });
      // Should be 20 pairs separated by 19 colons
      const parts = fpDelimited.split(':');
      assert.strictEqual(parts.length, 20);
      parts.forEach(p => assert.strictEqual(p.length, 2));
      // Re‑join should equal the plain hex string
      assert.strictEqual(parts.join(''), fpHex);
    });

    it('should return raw binary string when encoding is "binary"', function () {
      const bin = ssh.getPublicKeyFingerprint(key, {encoding: 'binary'});
      assert.strictEqual(typeof bin, 'string');
      assert.strictEqual(bin.length, 20); // SHA‑1 length
    });

    it('should throw on unknown encoding', function () {
      assert.throws(() => {
        ssh.getPublicKeyFingerprint(key, {encoding: 'base64'});
      }, /Unknown encoding "base64"/);
    });

    it('should honour a custom message digest (e.g., SHA‑1)', function () {
      const fpSha1 = ssh.getPublicKeyFingerprint(key, {md: forge.md.sha1.create(), encoding: 'hex'});
      // Compute expected SHA‑1 manually
      const sha1 = forge.md.sha1.create();
      const buf = forge.util.createBuffer();
      buf.putInt32('ssh-rsa'.length);
      buf.putString('ssh-rsa');
      (function _addBigIntegerToBuffer(buffer, val) {
        let hexVal = val.toString(16);
        if (hexVal[0] >= '8') hexVal = '00' + hexVal;
        const bytes = forge.util.hexToBytes(hexVal);
        buffer.putInt32(bytes.length);
        buffer.putBytes(bytes);
      })(buf, key.e);
      (function _addBigIntegerToBuffer(buffer, val) {
        let hexVal = val.toString(16);
        if (hexVal[0] >= '8') hexVal = '00' + hexVal;
        const bytes = forge.util.hexToBytes(hexVal);
        buffer.putInt32(bytes.length);
        buffer.putBytes(bytes);
      })(buf, key.n);
      sha1.start();
      sha1.update(buf.getBytes());
      const expected = sha1.digest().toHex();
      assert.strictEqual(fpSha1, expected);
    });
  });

  describe('Indirect tests for internal helpers', function () {
    it('should correctly add a string with length prefix (via publicKeyToOpenSSH)', function () {
      const comment = 'indirect-test';
      const result = ssh.publicKeyToOpenSSH(keypair.publicKey, comment);
      const base64 = result.split(' ')[1];
      const decoded = forge.util.decode64(base64);
      const buf = forge.util.createBuffer(decoded);
      // first field: type string
      const typeLen = buf.getInt32();
      const typeStr = buf.getBytes(typeLen);
      assert.strictEqual(typeStr, 'ssh-rsa');

      // second field: exponent (e)
      const eLen = buf.getInt32();
      const eBytes = buf.getBytes(eLen);
      const eVal = new forge.jsbn.BigInteger(forge.util.bytesToHex(eBytes), 16);
      assert.strictEqual(eVal.compareTo(keypair.publicKey.e), 0);

      // third field: modulus (n)
      const nLen = buf.getInt32();
      const nBytes = buf.getBytes(nLen);
      const nVal = new forge.jsbn.BigInteger(forge.util.bytesToHex(nBytes), 16);
      assert.strictEqual(nVal.compareTo(keypair.publicKey.n), 0);
    });

    it('should produce the same SHA‑1 digest as forge.md.sha1 (via privateKeyToPutty MAC)', function () {
      const pass = 'test-pass';
      const ppk = ssh.privateKeyToPutty(keypair.privateKey, pass, '');
      const macMatch = ppk.match(/Private-MAC: ([a-f0-9]{40})\r\n/);
      assert.ok(macMatch, 'MAC not found');
      const macFromFile = macMatch[1];

      // Re‑compute MAC using the same steps but with direct _sha1 logic
      const algorithm = 'ssh-rsa';
      const encryptionAlgorithm = 'aes256-cbc';
      const comment = '';

      // Build public buffer (same as earlier)
      const pubBuf = forge.util.createBuffer();
      pubBuf.putInt32(algorithm.length);
      pubBuf.putString(algorithm);
      (function _addBigIntegerToBuffer(buffer, val) {
        let hexVal = val.toString(16);
        if (hexVal[0] >= '8') hexVal = '00' + hexVal;
        const bytes = forge.util.hexToBytes(hexVal);
        buffer.putInt32(bytes.length);
        buffer.putBytes(bytes);
      })(pubBuf, keypair.privateKey.e);
      (function _addBigIntegerToBuffer(buffer, val) {
        let hexVal = val.toString(16);
        if (hexVal[0] >= '8') hexVal = '00' + hexVal;
        const bytes = forge.util.hexToBytes(hexVal);
        buffer.putInt32(bytes.length);
        buffer.putBytes(bytes);
      })(pubBuf, keypair.privateKey.n);

      // Private buffer (encrypted) – we can reuse the encrypted part from the PPK
      const privSection = ppk.split('\r\nPrivate-Lines: ')[1];
      const privLines = privSection.split('\r\n')[0];
      const privBase64 = privSection.split('\r\n')[1]; // first line after count
      const encryptedPrivBytes = forge.util.decode64(privBase64);
      const privBuf = forge.util.createBuffer(encryptedPrivBytes);

      // MAC key derived with SHA‑1
      const macKey = sha1Digest('putty-private-key-file-mac-key', pass);

      const macBuf = buildMacBuffer(
        algorithm,
        encryptionAlgorithm,
        comment,
        pubBuf,
        privBuf
      );
      const hmac = forge.hmac.create();
      hmac.start('sha1', macKey);
      hmac.update(macBuf.bytes());
      const expectedMac = hmac.digest().toHex();

      assert.strictEqual(macFromFile, expectedMac);
    });
  });
});
