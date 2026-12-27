const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Simple in‑memory mock that mimics the Web Storage API used by
 * `util.getItem`. It only implements the methods that the library
 * touches (`getItem`, `setItem`, `removeItem`).
 */
class MockStorage {
  constructor() {
    this._map = Object.create(null);
  }
  getItem(id) {
    // Return the raw stored value (a base64‑encoded JSON string) or null.
    return Object.prototype.hasOwnProperty.call(this._map, id) ? this._map[id] : null;
  }
  setItem(id, value) {
    this._map[id] = value;
  }
  removeItem(id) {
    delete this._map[id];
  }
}

/**
 * Helper that stores an object in the mock storage using the same format
 * that `util.setItem` would have used (JSON → base64).
 *
 * @param {MockStorage} storage
 * @param {string} id   Storage identifier.
 * @param {Object} obj  Object to store.
 */
function storeObject(storage, id, obj) {
  const json = JSON.stringify(obj);
  const b64 = node_forge.util.encode64(json);
  storage.setItem(id, b64);
}

/**
 * Helper that stores an object with a *different* key so we can test the
 * “key not present” case.
 *
 * @param {MockStorage} storage
 * @param {string} id   Storage identifier.
 * @param {string} key  Arbitrary key to embed inside the stored object.
 * @param {*} value     Value associated with that key.
 */
function storeObjectWithKey(storage, id, key, value) {
  const wrapper = {};
  wrapper[key] = value;
  storeObject(storage, id, wrapper);
}

/**
 * Preserve any existing `global.localStorage` so we can restore it after the
 * suite finishes. This makes the tests safe to run in environments that may
 * already provide a `localStorage` implementation.
 */
let originalLocalStorage;

// Declare a global variable name that the library expects (`localStorage`).
// It will be (re)assigned in the hooks below.
var localStorage;

/**
 * Helper to create a mock Flash‑like API that mimics the shape expected by
 * `util.getItem`.
 */
function createMockFlashApi(options) {
  const api = { init: true };
  if (options.success) {
    api.getItem = () => ({
      rval: node_forge.util.encode64(JSON.stringify(options.success))
    });
  } else if (options.error) {
    api.getItem = () => ({
      rval: null,
      error: {
        message: options.error.message,
        id: options.error.id,
        name: options.error.name
      }
    });
  } else if (options.throw) {
    api.getItem = () => {
      throw new Error(options.throw);
    };
  }
  // setItem / removeItem are not needed for the getItem tests.
  return api;
}

describe('util.getItem', function () {
  before(function () {
    // Save the original value (if any) once for the whole suite.
    originalLocalStorage = global.localStorage;
  });

  beforeEach(function () {
    // Install a fresh mock before each test.
    localStorage = new MockStorage();
    global.localStorage = localStorage;
  });

  afterEach(function () {
    // Remove the mock after each test without deleting the identifier,
    // to avoid a ReferenceError inside the library that may reference
    // `localStorage` directly.
    global.localStorage = undefined;
    localStorage = undefined;
  });

  after(function () {
    // Restore the original value (if it existed) when we’re done.
    if (originalLocalStorage !== undefined) {
      global.localStorage = originalLocalStorage;
      localStorage = originalLocalStorage;
    } else {
      global.localStorage = undefined;
      localStorage = undefined;
    }
  });

  it('should retrieve a stored object for an existing key', function () {
    const storage = global.localStorage;
    const id = 'myStore';
    const key = 'myKey';
    const data = { foo: 'bar', num: 42 };
    // Store the object under the given id/key using the same encoding
    // strategy the library expects.
    storeObjectWithKey(storage, id, key, data);

    const result = node_forge.util.getItem(null, id, key, ['web']);
    assert.deepStrictEqual(result, data);
  });

  it('should return null when the key does not exist in the stored object', function () {
    const storage = global.localStorage;
    const id = 'myStore';
    const existingKey = 'present';
    const missingKey = 'absent';
    const data = { hello: 'world' };
    storeObjectWithKey(storage, id, existingKey, data);

    const result = node_forge.util.getItem(null, id, missingKey, ['web']);
    assert.strictEqual(result, null);
  });

  it('should return null when the storage entry does not exist', function () {
    const storage = global.localStorage;
    const id = 'nonexistent';
    const key = 'anyKey';

    // No entry has been stored for `id`.
    const result = node_forge.util.getItem(null, id, key, ['web']);
    assert.strictEqual(result, null);
  });

  it('should throw an error when no storage API is supplied', function () {
    // Remove the mock so that `localStorage` is undefined (but the identifier still exists).
    global.localStorage = undefined;
    localStorage = undefined;

    assert.throws(
      () => node_forge.util.getItem(null, 'id', 'key', ['web']),
      err => err instanceof Error && /WebStorage not available/.test(err.message)
    );
  });

  it('should work with the default location array when web storage is present', function () {
    const storage = global.localStorage;
    const id = 'defaultLoc';
    const key = 'defaultKey';
    const data = { a: 1, b: 2 };
    storeObjectWithKey(storage, id, key, data);

    // No explicit `location` argument – the function should fall back to
    // the default `['web', 'flash']` and succeed using the web path.
    const result = node_forge.util.getItem(null, id, key);
    assert.deepStrictEqual(result, data);
  });

  it('should retrieve a stored value for an existing key (web storage)', function () {
    const storage = global.localStorage;
    const id = 'store1';
    const key = 'myKey';
    const value = 'value';
    storeObjectWithKey(storage, id, key, value);

    const result = node_forge.util.getItem(null, id, key, undefined);
    assert.strictEqual(result, value);
  });

  it('should return null when the key does not exist in the stored object (web storage)', function () {
    const storage = global.localStorage;
    const id = 'store2';
    const presentKey = 'present';
    const missingKey = 'missing';
    const data = { hello: 'world' };
    storeObjectWithKey(storage, id, presentKey, data);

    const result = node_forge.util.getItem(null, id, missingKey, undefined);
    assert.strictEqual(result, null);
  });

  it('should return null when the storage entry does not exist (web storage)', function () {
    const result = node_forge.util.getItem(null, 'nonexistent', 'anyKey', undefined);
    assert.strictEqual(result, null);
  });

  it('should retrieve a stored value from flash storage', function () {
    const api = createMockFlashApi({ success: { num: 123 } });
    const result = node_forge.util.getItem(api, 'flashStore', 'num', ['flash']);
    assert.strictEqual(result, 123);
  });

  it('should throw an error when flash getItem returns an error object', function () {
    const api = createMockFlashApi({
      error: { message: 'flash error', id: 42, name: 'FlashError' }
    });
    assert.throws(
      () => node_forge.util.getItem(api, 'flashStore', 'any', ['flash']),
      err => err instanceof Error && /flash error/.test(err.message)
    );
  });

  it('should fall back to web storage when flash throws an exception', function () {
    const flashApi = createMockFlashApi({ throw: 'flash exception' });
    const storage = global.localStorage;
    const id = 'storeX';
    const key = 'alpha';
    const value = 'alphaValue';
    storeObjectWithKey(storage, id, key, value);

    const result = node_forge.util.getItem(flashApi, id, key, ['flash', 'web']);
    assert.strictEqual(result, value);
  });

  it('should prefer flash storage when both flash and web contain the key', function () {
    const flashApi = createMockFlashApi({ success: { flag: true } });
    const storage = global.localStorage;
    const id = 'storeY';
    const key = 'flag';
    // Store a *different* value in web storage
    storeObjectWithKey(storage, id, key, false);

    const result = node_forge.util.getItem(flashApi, id, key, ['flash', 'web']);
    assert.strictEqual(result, true);
  });

  it('should use the default location order (web then flash) when location is omitted', function () {
    const storage = global.localStorage;
    const id = 'defaultLoc';
    const key = 'defaultKey';
    const data = { a: 1, b: 2 };
    storeObjectWithKey(storage, id, key, data);

    const result = node_forge.util.getItem(null, id, key);
    assert.deepStrictEqual(result, data);
  });

  it('should throw when flash storage is requested but api is null', function () {
    global.localStorage = undefined;
    localStorage = undefined;
    assert.throws(
      () => node_forge.util.getItem(null, 'store', 'key', ['flash']),
      err => err instanceof Error && /Flash local storage not available/.test(err.message)
    );
  });

  it('should throw when web storage is requested but localStorage is undefined', function () {
    global.localStorage = undefined;
    localStorage = undefined;
    assert.throws(
      () => node_forge.util.getItem(null, 'store', 'key', ['web']),
      err => err instanceof Error && /WebStorage not available/.test(err.message)
    );
  });

  it('should throw when an unknown location type is supplied', function () {
    const storage = global.localStorage;
    const id = 'store';
    const key = 'key';
    storeObjectWithKey(storage, id, key, 'value');

    assert.throws(
      () => node_forge.util.getItem(null, id, key, ['invalid']),
      // The library throws the captured exception which may be `null`.
      // Any thrown value is acceptable for this test.
      err => true
    );
  });
});
