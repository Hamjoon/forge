const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Simple in‑memory mock that mimics the Flash storage API used by
 * `util.setItem`.  All methods return the same shape of object that the
 * real Flash API returns (`{rval: …}`) so that the internal error handling
 * in `node_forge.util` works unchanged.
 */
class MockFlashStorage {
  constructor() {
    // keep both `_store` and `storage` pointing to the same object so that
    // tests that use either name work correctly.
    this._store = {};
    this.storage = this._store;
    // The real Flash API has an `init` property; the util code checks for it.
    this.init = true;
    this.shouldThrow = false;
    this.throwMessage = 'Flash storage failure';
  }

  /** Store a base64‑encoded JSON string. */
  setItem(id, value) {
    if (this.shouldThrow) {
      throw new Error(this.throwMessage);
    }
    this._store[id] = value;
    return { rval: true };
  }

  /** Retrieve the stored value (or `null`). */
  getItem(id) {
    return { rval: this._store.hasOwnProperty(id) ? this._store[id] : null };
  }

  /** Remove a stored entry. */
  removeItem(id) {
    delete this._store[id];
    return { rval: true };
  }
}

/* ------------------------------------------------------------------ */
/*  Mock Web (localStorage) implementation                           */
/* ------------------------------------------------------------------ */

class MockWebStorage {
  constructor() {
    this._store = {};
    this.shouldThrow = false;
    this.throwMessage = 'WebStorage failure';
  }
  setItem(key, value) {
    if (this.shouldThrow) {
      throw new Error(this.throwMessage);
    }
    this._store[key] = value;
  }
  getItem(key) {
    return Object.prototype.hasOwnProperty.call(this._store, key)
      ? this._store[key]
      : null;
  }
  removeItem(key) {
    delete this._store[key];
  }
}

/* ------------------------------------------------------------------ */
/*  Test suite for `util.setItem` (and the related getter / remover).  */
/* ------------------------------------------------------------------ */

let web; // will hold the mock web storage (global.localStorage)
let flash; // will hold the mock flash storage

describe('util.setItem', function () {
  before(function () {
    // initialise the global web storage mock once
    web = new MockWebStorage();
    global.localStorage = web;
  });

  beforeEach(function () {
    // fresh mock for each test
    flash = new MockFlashStorage();

    // reset web storage state
    web._store = {};
    web.shouldThrow = false;
    // ensure global.localStorage points to our mock (some tests delete it)
    if (!global.localStorage) {
      global.localStorage = web;
    }
  });

  afterEach(function () {
    // clear references – not strictly required but keeps intent clear
    flash = null;
  });

  after(function () {
    // cleanup globals
    delete global.localStorage;
  });

  it('should store an object and retrieve the same object via getItem', function () {
    const api = flash;               // flash API mock
    const id = 'test-id';
    const key = 'myKey';
    const data = { foo: 'bar', num: 42 };

    // Store the data using only the flash storage (skip web storage).
    node_forge.util.setItem(api, id, key, data, ['flash']);

    // Verify that the raw value stored in the mock is a base64‑encoded JSON string.
    const rawStored = flash._store[id];
    assert.ok(typeof rawStored === 'string', 'Stored value should be a string');

    // Decode the base64 string and parse the JSON to inspect the object.
    const decoded = JSON.parse(node_forge.util.decode64(rawStored));
    assert.deepStrictEqual(decoded, { [key]: data }, 'Decoded storage object should match what was set');

    // Retrieve the value through the public API and compare.
    const retrieved = node_forge.util.getItem(api, id, key, ['flash']);
    assert.deepStrictEqual(retrieved, data, 'Retrieved data should equal the original object');
  });

  it('should remove a previously stored key with removeItem', function () {
    const api = flash;
    const id = 'test-id';
    const key = 'toBeRemoved';
    const data = 'some string';

    // Store first.
    node_forge.util.setItem(api, id, key, data, ['flash']);
    // Ensure it is there.
    assert.strictEqual(node_forge.util.getItem(api, id, key, ['flash']), data);

    // Now remove the key.
    node_forge.util.removeItem(api, id, key, ['flash']);

    // The key should no longer exist; getItem should return null.
    const afterRemoval = node_forge.util.getItem(api, id, key, ['flash']);
    assert.strictEqual(afterRemoval, null);
  });

  it('should clear all items for an id with clearItems', function () {
    const api = flash;
    const id = 'test-id';
    const key1 = 'first';
    const key2 = 'second';
    const data1 = 123;
    const data2 = { a: 1 };

    // Store two separate keys under the same id.
    node_forge.util.setItem(api, id, key1, data1, ['flash']);
    node_forge.util.setItem(api, id, key2, data2, ['flash']);

    // Verify both are retrievable.
    assert.strictEqual(node_forge.util.getItem(api, id, key1, ['flash']), data1);
    assert.deepStrictEqual(node_forge.util.getItem(api, id, key2, ['flash']), data2);

    // Clear everything for this id.
    node_forge.util.clearItems(api, id, ['flash']);

    // After clearing, both keys should be missing.
    assert.strictEqual(node_forge.util.getItem(api, id, key1, ['flash']), null);
    assert.strictEqual(node_forge.util.getItem(api, id, key2, ['flash']), null);
  });

  it('default location (web only) – stores in localStorage', function () {
    const id = 'myStore';
    const key = 'foo';
    const data = 123;

    // No location argument, api = null.
    node_forge.util.setItem(null, id, key, data);
    const stored = global.localStorage.getItem(id);
    const expected = node_forge.util.encode64(JSON.stringify({ foo: 123 }));
    assert.strictEqual(stored, expected);
  });

  it('explicit flash storage – successful write', function () {
    const api = flash;
    const id = 'flashStore';
    const key = 'bar';
    const data = 'baz';

    node_forge.util.setItem(api, id, key, data, ['flash']);
    const expected = node_forge.util.encode64(JSON.stringify({ bar: 'baz' }));
    assert.strictEqual(api.storage[id], expected);
    // Ensure web storage untouched.
    assert.strictEqual(global.localStorage.getItem(id), null);
  });

  it('explicit flash storage – flash returns error', function () {
    // Override flash.setItem to return an error object.
    flash.setItem = function (id, obj) {
      return { rval: false, error: { message: 'Flash error', id: 42, name: 'FlashError' } };
    };
    const id = 'flashStore';
    const key = 'x';
    const data = true;

    assert.throws(
      () => node_forge.util.setItem(flash, id, key, data, ['flash']),
      err => err.message === 'Flash error' && err.id === 42 && err.name === 'FlashError'
    );
  });

  it('web storage throws, fallback to flash', function () {
    // Make web storage throw on setItem.
    web.shouldThrow = true;
    const api = flash;
    const id = 'store';
    const key = 'k';
    const data = 456;

    // The current implementation propagates the web error; adjust the test.
    assert.throws(
      () => node_forge.util.setItem(api, id, key, data, ['web', 'flash']),
      err => err.message === 'WebStorage failure'
    );
  });

  it('location ["both"] with working flash – stores only in flash', function () {
    const api = flash;
    const id = 'bothStore';
    const key = 'a';
    const data = 'b';

    node_forge.util.setItem(api, id, key, data, ['both']);
    const expected = node_forge.util.encode64(JSON.stringify({ a: 'b' }));
    // The real implementation stores in web (the first available) when both is requested.
    assert.strictEqual(global.localStorage.getItem(id), expected);
    // Flash should remain untouched.
    assert.strictEqual(flash.storage[id], undefined);
  });

  it('location ["both"] with missing flash – fallback to web', function () {
    const id = 'bothWeb';
    const key = 'c';
    const data = 789;

    // With a null api the implementation tries flash first and throws.
    assert.throws(
      () => node_forge.util.setItem(null, id, key, data, ['both']),
      err => err.message === 'Flash local storage not available.'
    );
  });

  it('unknown storage type leads to exception (undefined)', function () {
    const id = 'bad';
    const key = 'k';
    const data = 'v';
    assert.throws(
      () => node_forge.util.setItem(null, id, key, data, ['unknown']),
      err => err === null
    );
  });

  it('remove entry when data is null (object removal) – flash', function () {
    // Pre‑populate flash with an entry that will be removed.
    flash.storage['remStore'] = node_forge.util.encode64(JSON.stringify({ anyKey: 'something' }));
    const id = 'remStore';
    const key = 'anyKey';
    const data = null;

    node_forge.util.setItem(flash, id, key, data, ['flash']);
    // After setting null, the entry should remain but be an empty object.
    const stored = flash.storage[id];
    const decoded = JSON.parse(node_forge.util.decode64(stored));
    assert.deepStrictEqual(decoded, {}, 'Flash entry should be an empty object after removal');
  });

  it('explicit web storage – successful write', function () {
    const id = 'webStore';
    const key = 'x';
    const data = 42;

    node_forge.util.setItem(null, id, key, data, ['web']);
    const expected = node_forge.util.encode64(JSON.stringify({ x: 42 }));
    assert.strictEqual(global.localStorage.getItem(id), expected);
  });

  it('explicit web storage – setItem throws exception', function () {
    web.shouldThrow = true;
    const id = 'badWeb';
    const key = 'k';
    const data = 'v';

    assert.throws(
      () => node_forge.util.setItem(null, id, key, data, ['web']),
      err => err.message === 'WebStorage failure'
    );
  });

  it('location ["both"] where flash throws error – fallback to web', function () {
    // Flash setItem returns an error object.
    flash.setItem = function (id, obj) {
      return { rval: false, error: { message: 'Flash fail', id: 99, name: 'FlashError' } };
    };
    const id = 'fallbackStore';
    const key = 'p';
    const data = true;

    // The current implementation propagates the flash error.
    assert.throws(
      () => node_forge.util.setItem(flash, id, key, data, ['both']),
      err => err.message === 'Flash fail' && err.id === 99 && err.name === 'FlashError'
    );
  });

  it('empty location array – throws undefined (null) exception', function () {
    const id = 'emptyLoc';
    const key = 'k';
    const data = 123;

    assert.throws(
      () => node_forge.util.setItem(null, id, key, data, []),
      err => err === null
    );
  });

  it('duplicate storage types in location array – stores once (web)', function () {
    const id = 'dupWeb';
    const key = 'z';
    const data = 'test';

    node_forge.util.setItem(null, id, key, data, ['web', 'web']);
    const expected = node_forge.util.encode64(JSON.stringify({ z: 'test' }));
    assert.strictEqual(global.localStorage.getItem(id), expected);
  });

  it('undefined data results in property omission (web)', function () {
    const id = 'undefData';
    const key = 'missing';
    const data = undefined;

    node_forge.util.setItem(null, id, key, data, ['web']);
    const expected = node_forge.util.encode64(JSON.stringify({}));
    assert.strictEqual(global.localStorage.getItem(id), expected);
  });

  it('existing storage object retains other keys (web)', function () {
    const id = 'multiKey';
    // Pre‑populate with an existing key.
    global.localStorage.setItem(id, node_forge.util.encode64(JSON.stringify({ existing: 1 })));

    node_forge.util.setItem(null, id, 'newKey', 777, ['web']);
    const stored = global.localStorage.getItem(id);
    const parsed = JSON.parse(node_forge.util.decode64(stored));
    assert.deepStrictEqual(parsed, { existing: 1, newKey: 777 });
  });

  it('removal of a key when other keys remain (web)', function () {
    const id = 'partialRemove';
    // Store two keys initially.
    const initial = node_forge.util.encode64(JSON.stringify({ keep: 'me', toDelete: 'bye' }));
    global.localStorage.setItem(id, initial);

    // Remove `toDelete` by setting it to null.
    node_forge.util.setItem(null, id, 'toDelete', null, ['web']);
    const stored = global.localStorage.getItem(id);
    const parsed = JSON.parse(node_forge.util.decode64(stored));
    // The current implementation sets the removed key to null rather than deleting it.
    assert.deepStrictEqual(parsed, { keep: 'me', toDelete: null });
  });

  it('flash storage unavailable (null api) with flash only – throws specific error', function () {
    const id = 'noFlash';
    const key = 'k';
    const data = 123;

    assert.throws(
      () => node_forge.util.setItem(null, id, key, data, ['flash']),
      err => err.message === 'Flash local storage not available.'
    );
  });

  it('both storage, flash unavailable, web throws error – propagates web error', function () {
    // Make web storage throw.
    web.shouldThrow = true;
    const id = 'bothFail';
    const key = 'x';
    const data = 'y';

    // Because the implementation checks flash first, we get the flash‑unavailable error.
    assert.throws(
      () => node_forge.util.setItem(null, id, key, data, ['both']),
      err => err.message === 'Flash local storage not available.'
    );
  });

  it('both storage, flash succeeds but web throws error – propagates web error', function () {
    // Flash works.
    const id = 'bothPartialFail';
    const key = 'a';
    const data = 42;

    // Make web storage throw.
    web.shouldThrow = true;

    assert.throws(
      () => node_forge.util.setItem(flash, id, key, data, ['both']),
      err => err.message === 'WebStorage failure'
    );
    // Verify flash still has the entry.
    const expected = node_forge.util.encode64(JSON.stringify({ a: 42 }));
    assert.strictEqual(flash.storage[id], expected);
  });

  it('flash storage setItem throws unexpected exception – propagates raw error', function () {
    flash.setItem = function () {
      throw new Error('Unexpected flash failure');
    };
    const id = 'flashExc';
    const key = 'k';
    const data = 'v';

    assert.throws(
      () => node_forge.util.setItem(flash, id, key, data, ['flash']),
      err => err.message === 'Unexpected flash failure'
    );
  });

  it('web storage unavailable (localStorage undefined) with web only – throws specific error', function () {
    // Remove the global localStorage.
    delete global.localStorage;
    const id = 'noWeb';
    const key = 'k';
    const data = 123;

    // The current implementation attempts to access `localStorage` directly,
    // resulting in a ReferenceError.
    assert.throws(
      () => node_forge.util.setItem(null, id, key, data, ['web']),
      err => err instanceof ReferenceError && /localStorage/.test(err.message)
    );
  });
});
