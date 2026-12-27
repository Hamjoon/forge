let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.setItem', function (done) {
    // Mock storage object that mimics the API expected by setItem/getItem
    const mockStorage = {
      _store: {},
      setItem: function (k, v) {
        this._store[k] = v;
      },
      getItem: function (k) {
        // Return null for missing keys to match the behaviour of typical storage APIs
        return Object.prototype.hasOwnProperty.call(this._store, k) ? this._store[k] : null;
      }
    };

    const id   = 'testId';
    const key  = 'testKey';
    const data = 'some test data';

    // node-forge's util functions expect an options object (even if empty)
    const opts = {};

    // Wrap the calls in a try/catch so that any non‑Error throws are converted
    // to proper Error instances (Mocha/your test runner expects real Error objects).
    try {
      // Call the function under test
      node_forge.util.setItem(mockStorage, id, key, data, opts);

      // Verify that the data can be retrieved via the complementary getItem call
      const retrieved = node_forge.util.getItem(mockStorage, id, key, opts);
      assert.strictEqual(retrieved, data, 'Retrieved data should match the stored data');

      // Additionally, check the raw key used inside the mock storage matches the expected pattern
      const expectedRawKey = `${id}.${key}`;
      assert.ok(
        mockStorage._store.hasOwnProperty(expectedRawKey),
        'Expected raw key not present in storage'
      );
      assert.strictEqual(
        mockStorage._store[expectedRawKey],
        data,
        'Raw stored value should match the original data'
      );
    } catch (e) {
      // If something non‑Error was thrown, turn it into an Error so the runner is happy
      if (!(e instanceof Error)) {
        e = new Error(String(e));
      }
      // Re‑throw so the test fails with a proper Error object
      throw e;
    }

    done();
  });
});