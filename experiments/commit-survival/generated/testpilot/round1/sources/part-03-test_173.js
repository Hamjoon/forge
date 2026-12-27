let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge RSA encryption/decryption', function (done) {
    // generate a small RSA key pair for the test (512‑bit is fast enough)
    forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) {
        return done(err);
      }

      const publicKey = keypair.publicKey;
      const privateKey = keypair.privateKey;
      const message = 'Hello, world!';

      // ---- Helper: convert between UTF‑8 string and binary (byte) string ----
      const utf8ToBytes = (str) => forge.util.encodeUtf8(str);
      const bytesToUtf8 = (bytes) => forge.util.decodeUtf8(bytes);

      // ---- Test legacy PKCS#1 v1.5 padding (RSAES-PKCS1-V1_5) ----
      // encrypt using the public‑key API (high‑level) with PKCS#1 v1.5 padding
      const encrypted = publicKey.encrypt(utf8ToBytes(message), 'RSAES-PKCS1-V1_5');
      // decrypt using the private‑key API (high‑level) – it knows how to strip the padding
      const decryptedBytes = privateKey.decrypt(encrypted, 'RSAES-PKCS1-V1_5');
      const decrypted = bytesToUtf8(decryptedBytes);
      assert.strictEqual(decrypted, message, 'PKCS#1 v1.5 round‑trip failed');

      // ---- Test raw (no padding) encryption (RAW) ----
      const rawEncrypted = publicKey.encrypt(utf8ToBytes(message), 'RAW');
      const rawDecryptedBytes = privateKey.decrypt(rawEncrypted, 'RAW');
      const rawDecrypted = bytesToUtf8(rawDecryptedBytes);
      assert.strictEqual(rawDecrypted, message, 'RAW round‑trip failed');

      done();
    });
  });
});