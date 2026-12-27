const assert = require('assert');
const node_forge = require('node-forge');

describe('util.setItem', function () {
  // simple mock flash storage that mimics the API used by util.setItem/_getStorageObject
  let mockFlash;

  // helper to create a fresh mock before each test
  beforeEach(function () {
    const storage = {};

    mockFlash = {
      // indicate this is the flash implementation (used by _getStorageObject)
      init: true,

      // flash getItem returns an object with a `rval` property
      getItem: function (id) {
        // return {rval: <string>|null}
        return { rval: storage.hasOwnProperty(id) ? storage[id] : null };
      },

      // flash setItem stores the string and returns undefined (acceptable)
      setItem: function (id, value) {
        storage[id] = value;
        // undefined is fine – _setStorageObject only checks for defined return values
      },

      // flash removeItem deletes the entry
      removeItem: function (id) {
        delete storage[id];
      },

      // expose the raw storage for debugging if needed
      _raw: storage
    };
  });

  afterEach(function () {
    // ensure no leftover references
    mockFlash = null;
  });

  it('should store an object and retrieve it correctly using flash storage', function () {
    const api = mockFlash;
    const id = 'myStorage';
    const key = 'myKey';
    const data = { foo: 'bar', num: 42 };

    // Store the data
    node_forge.util.setItem(api, id, key, data, ['flash']);

    // Retrieve the data
    const retrieved = node_forge.util.getItem(api, id, key, ['flash']);

    // The retrieved value should deep‑equal the original object
    assert.deepStrictEqual(retrieved, data);
  });

  it('should preserve multiple keys within the same storage object', function () {
    const api = mockFlash;
    const id = 'multiStorage';

    // First key/value
    node_forge.util.setItem(api, id, 'key1', { a: 1 }, ['flash']);
    // Second key/value
    node_forge.util.setItem(api, id, 'key2', { b: 2 }, ['flash']);

    // Retrieve both keys
    const val1 = node_forge.util.getItem(api, id, 'key1', ['flash']);
    const val2 = node_forge.util.getItem(api, id, 'key2', ['flash']);

    assert.deepStrictEqual(val1, { a: 1 });
    assert.deepStrictEqual(val2, { b: 2 });
  });

  it('should throw an error when no storage API is provided (default web storage)', function () {
    // In a Node environment there is no `localStorage`, so the default
    // location ['web', 'flash'] will ultimately try the flash path and fail.
    // The error message from the library is "Flash local storage not available."
    assert.throws(() => {
      node_forge.util.setItem(null, 'id', 'key', { x: 1 });
    }, /Flash local storage not available/);
  });
});
