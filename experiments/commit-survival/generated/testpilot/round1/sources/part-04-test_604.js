let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node_forge.pkcs7.createEncryptedData', function(done) {
    // Create an EncryptedData object
    const encryptedData = node_forge.pkcs7.createEncryptedData();

    // Verify the basic structure of the returned object
    assert.strictEqual(encryptedData.type, node_forge.pki.oids.encryptedData, 'type should be encryptedData OID');
    assert.strictEqual(encryptedData.version, 0, 'version should be 0');
    assert.strictEqual(
      encryptedData.encryptedContent.algorithm,
      node_forge.pki.oids['aes256-CBC'],
      'algorithm should be aes256-CBC OID'
    );

    // Ensure required methods exist
    assert.strictEqual(typeof encryptedData.fromAsn1, 'function', 'fromAsn1 should be a function');
    assert.strictEqual(typeof encryptedData.decrypt, 'function', 'decrypt should be a function');

    // Calling decrypt without providing a key should not throw (it will simply attempt decryption on empty content)
    assert.doesNotThrow(() => encryptedData.decrypt(), 'decrypt should not throw when called without a key');

    done();
  });
});