let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.rsa.generateKeyPair', function(done) {
    // increase timeout for key generation on slower CI runners
    this.timeout(10000);
    // generate a small key pair for speed; workers:0 forces synchronous generation in the callback path
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001, workers: 0}, function(err, keypair) {
      assert.ifError(err);
      assert(keypair, 'Keypair should be defined');
      assert(keypair.privateKey, 'Private key should be present');
      assert(keypair.publicKey, 'Public key should be present');

      // simple encrypt/decrypt round‑trip to verify the keys work
      const plaintext = 'hello';
      const encrypted = keypair.publicKey.encrypt(plaintext, 'RSA-OAEP');
      const decrypted = keypair.privateKey.decrypt(encrypted, 'RSA-OAEP');

      assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original');
      done();
    });
  });
});