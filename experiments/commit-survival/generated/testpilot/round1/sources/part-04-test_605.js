let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.pkcs7.createEncryptedData', function(done) {
    // Create an EncryptedData object
    const encryptedData = node_forge.pkcs7.createEncryptedData();

    // Verify the basic structure of the returned object
    assert.strictEqual(
      encryptedData.type,
      node_forge.pki.oids.encryptedData,
      'type should be encryptedData OID'
    );
    assert.strictEqual(encryptedData.version, 0, 'version should be 0');
    assert.strictEqual(
      encryptedData.encryptedContent.algorithm,
      node_forge.pki.oids['aes256-CBC'],
      'algorithm should be aes256-CBC OID'
    );

    // Ensure required methods exist
    assert.strictEqual(typeof encryptedData.fromAsn1, 'function', 'fromAsn1 should be a function');
    assert.strictEqual(typeof encryptedData.decrypt, 'function', 'decrypt should be a function');

    // Provide a dummy symmetric key so that decrypt does not throw.
    // aes256-CBC expects a 32‑byte (256‑bit) key.
    const dummyKey = node_forge.random.getBytesSync(32);
    // The decrypt method expects an object with a `key` property.
    assert.doesNotThrow(
      () => encryptedData.decrypt({key: dummyKey}),
      'decrypt should not throw when called with a dummy key'
    );

    done();
  });
});