let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.removeItem', function(done) {
    // Create a mock storage object that records the key passed to removeItem
    const mockStorage = {
      removedKey: null,
      removeItem: function(key) {
        this.removedKey = key;
      }
    };

    // Parameters for the util.removeItem call
    const api = 'localStorage';   // the API name (not used by our mock)
    const id = 'testNamespace';  // namespace/id
    const key = 'testKey';        // key to be removed

    // Call the function under test, passing the mock storage as the location argument
    node_forge.util.removeItem(api, id, key, mockStorage);

    // The expected full key is "id.key"
    const expectedFullKey = `${id}.${key}`;

    // Verify that the mock storage's removeItem was invoked with the correct key
    assert.strictEqual(mockStorage.removedKey, expectedFullKey, 
      `removeItem should be called with "${expectedFullKey}"`);

    done();
  });
});