let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.rsa.encrypt', function(done) {
    // generate a small RSA key pair for the test (512‑bit is fast enough)
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) {
        return done(err);
      }

      const publicKey = keypair.publicKey;
      const privateKey = keypair.privateKey;
      const message = 'Hello, world!';

      // ---- Test legacy PKCS#1 v1.5 padding (bt = 0x02) ----
      // encrypt using the low‑level RSA encrypt function
      const encrypted = node_forge.pki.rsa.encrypt(message, publicKey, 0x02);
      // decrypt using the high‑level API (which knows how to strip PKCS#1 v1.5 padding)
      const decrypted = privateKey.decrypt(encrypted, 'RSAES-PKCS1-V1_5');
      assert.strictEqual(decrypted, message, 'PKCS#1 v1.5 round‑trip failed');

      // ---- Test raw (no padding) encryption (bt = false) ----
      const rawEncrypted = node_forge.pki.rsa.encrypt(message, publicKey, false);
      // decrypt raw data; the high‑level API supports a 'RAW' scheme for this
      const rawDecrypted = privateKey.decrypt(rawEncrypted, 'RAW');
      assert.strictEqual(rawDecrypted, message, 'RAW round‑trip failed');

      done();
    });
  });
});