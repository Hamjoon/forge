let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.util.setItem', function(done) {
    // Create a simple in‑memory mock storage that mimics the Web Storage API
    const mockStorage = {
      // storage container
      _store: {},
      getItem: function(k) {
        // Return null when the key does not exist (Web Storage behaviour)
        return Object.prototype.hasOwnProperty.call(this._store, k) ? this._store[k] : null;
      },
      setItem: function(k, v) {
        this._store[k] = v;
      },
      removeItem: function(k) {
        delete this._store[k];
      },
      clear: function() {
        this._store = {};
      }
    };

    // Parameters for the util functions
    const api = null;          // not used by the util implementation
    const id = 'myTestId';
    const key = 'myTestKey';
    const data = 'some test data';

    // Store the value using the function under test
    node_forge.util.setItem(api, id, key, data, mockStorage);

    // Retrieve the value using the complementary getter
    const retrieved = node_forge.util.getItem(api, id, key, mockStorage);

    // Verify that the stored and retrieved values match
    assert.strictEqual(retrieved, data);

    done();
  });
});