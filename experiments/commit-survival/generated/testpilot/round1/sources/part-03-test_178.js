let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.rsa.generateKeyPair', function(done) {
    // ---- Synchronous usage (no callback) ----
    const syncKeys = node_forge.pki.rsa.generateKeyPair();
    // basic existence checks
    assert(syncKeys.privateKey, 'sync privateKey should exist');
    assert(syncKeys.publicKey, 'sync publicKey should exist');
    // public key should correspond to private key (n and e)
    assert.strictEqual(
      syncKeys.publicKey.n.toString(16),
      syncKeys.privateKey.n.toString(16),
      'sync modulus (n) should match'
    );
    assert.strictEqual(
      syncKeys.publicKey.e.toString(16),
      syncKeys.privateKey.e.toString(16),
      'sync exponent (e) should match'
    );

    // ---- Asynchronous usage (with callback) ----
    // Use a small key size for speed; 512 bits is acceptable for the test.
    node_forge.pki.rsa.generateKeyPair(512, 0x10001, {}, function(err, asyncKeys) {
      // Ensure no error was thrown
      assert.ifError(err);
      // basic existence checks
      assert(asyncKeys.privateKey, 'async privateKey should exist');
      assert(asyncKeys.publicKey, 'async publicKey should exist');
      // public key should correspond to private key (n and e)
      assert.strictEqual(
        asyncKeys.publicKey.n.toString(16),
        asyncKeys.privateKey.n.toString(16),
        'async modulus (n) should match'
      );
      assert.strictEqual(
        asyncKeys.publicKey.e.toString(16),
        asyncKeys.privateKey.e.toString(16),
        'async exponent (e) should match'
      );
      done();
    });
  });
});