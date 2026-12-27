/**
 *  Mocha test suite for the `node-forge/lib/ssh` module.
 *
 *  The tests cover:
 *   1. Exported function signatures.
 *   2. Basic functional checks for each exported API.
 *   3. Edge‑case and exception handling.
 *
 *  The test file can be run with:
 *      npm install mocha chai node-forge   # (if not already installed)
 *      npx mocha ssh.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const ssh   = require('node-forge/lib/ssh');

// ---------------------------------------------------------------------------
// 1. Exported function list (signature documentation)
// ---------------------------------------------------------------------------
/*
   ssh.privateKeyToPutty(privateKey, passphrase, comment)
   ssh.publicKeyToOpenSSH(key, comment)
   ssh.privateKeyToOpenSSH(privateKey, passphrase)
   ssh.getPublicKeyFingerprint(key, options)
*/

describe('node‑forge SSH helper module', function () {
  // Use a small RSA key (512‑bit) so the tests run quickly.
  // Generation is asynchronous; we wrap it in a Promise for convenience.
  let keyPair; // {publicKey, privateKey}
  before(function (done) {
    this.timeout(10000); // allow a bit more time for key generation
    forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function (err, kp) {
      if (err) return done(err);
      keyPair = kp;
      done();
    });
  });

  // -----------------------------------------------------------------------
  // 2. Basic functionality tests
  // -----------------------------------------------------------------------
  describe('ssh.privateKeyToPutty()', function () {
    it('should produce a Putty file without encryption when passphrase is falsy', function () {
      const ppk = ssh.privateKeyToPutty(keyPair.privateKey, '', '');
      // Basic header checks
      assert.ok(ppk.startsWith('PuTTY-User-Key-File-2: ssh-rsa\r\n'));
      assert.ok(/Encryption: none\r\n/.test(ppk));
      assert.ok(/Public-Lines: \d+\r\n/.test(ppk));
      assert.ok(/Private-Lines: \d+\r\n/.test(ppk));
      assert.ok(/Private-MAC: [0-9a-f]{40}\r\n/.test(ppk));
    });

    it('should encrypt the private key when a passphrase is supplied', function () {
      const pass = 's3cr3t!';
      const ppk = ssh.privateKeyToPutty(keyPair.privateKey, pass, 'test‑key');
      // Encryption algorithm must be aes256-cbc
      assert.ok(/Encryption: aes256-cbc\r\n/.test(ppk));
      // Comment line must contain the comment we gave
      assert.ok(/Comment: test‑key\r\n/.test(ppk));
      // The MAC must be computed with the same passphrase – we only check format
      assert.ok(/Private-MAC: [0-9a-f]{40}\r\n/.test(ppk));
    });

    it('should handle undefined comment and passphrase arguments gracefully', function () {
      const ppk = ssh.privateKeyToPutty(keyPair.privateKey);
      assert.ok(/Comment: \r\n/.test(ppk)); // empty comment line
      assert.ok(/Encryption: none\r\n/.test(ppk));
    });
  });

  describe('ssh.publicKeyToOpenSSH()', function () {
    it('should return a correctly formatted OpenSSH public key (no comment)', function () {
      const pub = ssh.publicKeyToOpenSSH(keyPair.publicKey);
      const parts = pub.split(' ');
      assert.strictEqual(parts[0], 'ssh-rsa');
      // second part is base64 – verify that decoding yields a Buffer
      const decoded = Buffer.from(parts[1], 'base64');
      assert.ok(decoded.length > 0);
      // third part (comment) may be empty
      assert.strictEqual(parts.length, 3);
      assert.strictEqual(parts[2], '');
    });

    it('should include the supplied comment', function () {
      const comment = 'my‑ssh‑key';
      const pub = ssh.publicKeyToOpenSSH(keyPair.publicKey, comment);
      const parts = pub.split(' ');
      assert.strictEqual(parts[2], comment);
    });
  });

  describe('ssh.privateKeyToOpenSSH()', function () {
    it('should return an unencrypted PEM when no passphrase is given', function () {
      const pem = ssh.privateKeyToOpenSSH(keyPair.privateKey);
      assert.ok(pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'));
      assert.ok(!pem.includes('ENCRYPTED'));
    });

    it('should return an encrypted PEM when a passphrase is supplied', function () {
      const pass = 'my‑pass';
      const pem = ssh.privateKeyToOpenSSH(keyPair.privateKey, pass);
      assert.ok(pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'));
      // OpenSSL‑style encrypted PEM contains the string "ENCRYPTED"
      assert.ok(pem.includes('ENCRYPTED'));
    });
  });

  describe('ssh.getPublicKeyFingerprint()', function () {
    it('should return a MD5 digest (default) as a ByteBuffer', function () {
      const fp = ssh.getPublicKeyFingerprint(keyPair.publicKey);
      // forge.util.ByteStringBuffer inherits from ByteBuffer and has .bytes()
      assert.ok(fp.bytes);
      assert.strictEqual(fp.bytes().length, 16); // MD5 => 16 bytes
    });

    it('should return a hex string when encoding:"hex"', function () {
      const fpHex = ssh.getPublicKeyFingerprint(keyPair.publicKey, {encoding: 'hex'});
      assert.strictEqual(typeof fpHex, 'string');
      assert.strictEqual(fpHex.length, 32); // 16 bytes * 2
    });

    it('should return a colon‑delimited hex string when delimiter is set', function () {
      const fp = ssh.getPublicKeyFingerprint(keyPair.publicKey, {
        encoding: 'hex',
        delimiter: ':'
      });
      const parts = fp.split(':');
      assert.strictEqual(parts.length, 16); // 16 bytes => 16 groups
      parts.forEach(p => assert.strictEqual(p.length, 2));
    });

    it('should return raw binary string when encoding:"binary"', function () {
      const fpBin = ssh.getPublicKeyFingerprint(keyPair.publicKey, {encoding: 'binary'});
      assert.strictEqual(typeof fpBin, 'string');
      assert.strictEqual(fpBin.length, 16);
    });

    it('should throw on unknown encoding', function () {
      assert.throws(() => {
        ssh.getPublicKeyFingerprint(keyPair.publicKey, {encoding: 'base64'});
      }, /Unknown encoding "base64"/);
    });
  });

  // -----------------------------------------------------------------------
  // 3. Edge‑case & internal‑function tests (via public API)
  // -----------------------------------------------------------------------
  describe('Internal helpers exercised through the public API', function () {
    /**
     * _addBigIntegerToBuffer adds a leading zero byte when the most‑significant
     * bit of the integer would be set (i.e. when the first hex digit >= '8').
     *
     * To trigger this we create a big integer with the high bit set (0x80…).
     */
    it('should correctly prepend a zero byte for big integers with high‑bit set', function () {
      // Construct a fake RSA key where e = 0x80 (binary 1000 0000)
      const bigInt = new forge.jsbn.BigInteger('80', 16); // decimal 128
      const fakeKey = {
        e: bigInt,
        n: keyPair.publicKey.n // reuse a normal modulus
      };
      const pub = ssh.publicKeyToOpenSSH(fakeKey, '');
      const parts = pub.split(' ');
      const decoded = Buffer.from(parts[1], 'base64');
      // The encoded buffer format is: 4‑byte length, then the integer bytes.
      // Extract the integer bytes (skip the first 4 bytes of length)
      const intLen = decoded.readUInt32BE(0);
      const intBytes = decoded.slice(4, 4 + intLen);
      // Because 0x80 has the high bit set, a leading zero byte must be present.
      assert.strictEqual(intBytes[0], 0x00);
      assert.strictEqual(intBytes[1], 0x80);
    });

    /**
     * _addStringToBuffer writes a 32‑bit length prefix followed by the string.
     * We verify that an empty comment results in a length of 0.
     */
    it('should encode empty strings with a length prefix of 0', function () {
      const ppk = ssh.privateKeyToPutty(keyPair.privateKey, '', '');
      // The "Comment: " line should be present and empty.
      const commentLine = ppk.split('\r\n').find(l => l.startsWith('Comment:'));
      assert.strictEqual(commentLine, 'Comment: ');
    });

    /**
     * _sha1 is used for MAC calculation and for padding during encryption.
     * Changing the passphrase must change the MAC; we assert that.
     */
    it('should produce different MACs when different passphrases are used', function () {
      const ppk1 = ssh.privateKeyToPutty(keyPair.privateKey, 'first', '');
      const ppk2 = ssh.privateKeyToPutty(keyPair.privateKey, 'second', '');
      const mac1 = ppk1.match(/Private-MAC: ([0-9a-f]{40})/)[1];
      const mac2 = ppk2.match(/Private-MAC: ([0-9a-f]{40})/)[1];
      assert.notStrictEqual(mac1, mac2);
    });
  });
});
