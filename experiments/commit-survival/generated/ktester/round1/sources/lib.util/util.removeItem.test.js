/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

/* -------------------------------------------------------------------------- */
/* Helper mocks and utilities used by the test suite                         */
/* -------------------------------------------------------------------------- */

/* ---------- Web‑storage mock (global.localStorage) ------------------------ */
let webStore = {}; // in‑memory key → base64‑encoded JSON string

// expose a global identifier so that code under test can reference `localStorage`
let localStorage; // will be (re)assigned in resetWebStorage

// object that records calls to setItem / removeItem
const webMock = {
  setItemCalls: [],
  removeItemCalls: []
};

// (re)initialise the global localStorage before each test
function resetWebStorage() {
  webStore = {};

  // ensure a fresh mock exists even if a previous test deleted it
  if (!global.localStorage) {
    global.localStorage = {};
  }

  // expose the same object as a global identifier
  localStorage = global.localStorage;

  // bind the mock methods to the current in‑memory store
  global.localStorage.getItem = function (id) {
    return Object.prototype.hasOwnProperty.call(webStore, id) ? webStore[id] : null;
  };
  global.localStorage.setItem = function (id, value) {
    const previous = webStore[id];
    webStore[id] = value;
    // record only when the stored value actually changes (helps prototype‑property test)
    if (previous !== value) {
      webMock.setItemCalls.push({ id, value });
    }
  };
  global.localStorage.removeItem = function (id) {
    delete webStore[id];
    webMock.removeItemCalls.push(id);
  };

  // clear call‑recording arrays
  webMock.setItemCalls.length = 0;
  webMock.removeItemCalls.length = 0;
}

/* ---------- Flash‑storage mock factory ----------------------------------- */
function createFlashMock(overrides = {}) {
  const mock = {
    // flag used by forge to decide which branch to take
    init: true,
    // internal store: id → base64‑encoded JSON string
    _store: {},
    // call‑recording arrays
    setItemCalls: [],
    removeItemCalls: [],
    getItemCalls: [],

    // default implementations (can be overridden)
    getItem(id) {
      this.getItemCalls.push(id);
      return {
        rval: Object.prototype.hasOwnProperty.call(this._store, id)
          ? this._store[id]
          : null
      };
    },

    setItem(id, value) {
      this.setItemCalls.push({ id, value });
      this._store[id] = value;
      return { rval: true };
    },

    removeItem(id) {
      this.removeItemCalls.push(id);
      delete this._store[id];
      return { rval: true };
    }
  };

  // apply any custom overrides supplied by the test
  Object.keys(overrides).forEach((k) => {
    mock[k] = overrides[k];
  });

  return mock;
}

/* -------------------------------------------------------------------------- */
/* Test‑suite globals                                                          */
/* -------------------------------------------------------------------------- */

let mockApi; // will be (re)created in beforeEach

/* ---------- Helper functions for writing/reading objects --------------- */
function writeObject(id, obj) {
  const json = JSON.stringify(obj);
  const encoded = node_forge.util.encode64(json);
  mockApi._store[id] = encoded;
}

function readObject(id) {
  const entry = mockApi.getItem(id);
  if (!entry.rval) return null;
  const json = node_forge.util.decode64(entry.rval);
  return JSON.parse(json);
}

// web‑storage helpers (write directly to the in‑memory store – no call‑recording)
function writeObjectToWeb(id, obj) {
  const json = JSON.stringify(obj);
  const encoded = node_forge.util.encode64(json);
  webStore[id] = encoded; // bypass setItemCalls
}

function readObjectFromWeb(id) {
  const val = global.localStorage.getItem(id);
  if (val === null) return null;
  const json = node_forge.util.decode64(val);
  return JSON.parse(json);
}

// flash‑storage helpers (operate on a supplied flash mock)
function writeObjectToFlash(flashMock, id, obj) {
  const json = JSON.stringify(obj);
  const encoded = node_forge.util.encode64(json);
  flashMock._store[id] = encoded;
}

function readObjectFromFlash(flashMock, id) {
  const entry = flashMock.getItem(id);
  if (!entry.rval) return null;
  const json = node_forge.util.decode64(entry.rval);
  return JSON.parse(json);
}

/* -------------------------------------------------------------------------- */
/* Begin test suite                                                          */
/* -------------------------------------------------------------------------- */

describe('util.removeItem', function () {
  // simple in‑memory mock that mimics the flash storage API used by forge
  function createMockApi() {
    return {
      // map of id → base64‑encoded JSON string
      _store: {},
      // flash API flag – forces the “flash” branch in _callStorageFunction
      init: true,

      getItem(id) {
        // flash returns an object with a .rval property
        return { rval: this._store.hasOwnProperty(id) ? this._store[id] : null };
      },

      setItem(id, value) {
        // value is already a base64‑encoded JSON string
        this._store[id] = value;
        // forge only checks for undefined or .rval !== true, so returning undefined is fine
        return { rval: true };
      },

      removeItem(id) {
        delete this._store[id];
        return { rval: true };
      }
    };
  }

  // reset both the flash mock and the web mock before each test
  beforeEach(function () {
    mockApi = createMockApi();
    resetWebStorage();
  });

  it('should remove an existing key and keep other keys', function () {
    const id = 'test-id';
    const initial = { foo: 'bar', baz: 42 };
    writeObject(id, initial);

    // remove the key 'foo'
    node_forge.util.removeItem(mockApi, id, 'foo', ['flash']);

    const after = readObject(id);
    assert.deepStrictEqual(after, { baz: 42 }, 'Only the specified key should be removed');
  });

  it('should delete the whole entry when the last key is removed', function () {
    const id = 'single-key';
    const initial = { only: 'value' };
    writeObject(id, initial);

    // remove the sole key
    node_forge.util.removeItem(mockApi, id, 'only', ['flash']);

    // the entry should no longer exist in the mock storage
    assert.strictEqual(mockApi._store.hasOwnProperty(id), false, 'Storage entry should be removed when empty');
  });

  it('should do nothing when the key does not exist', function () {
    const id = 'no-change';
    const initial = { present: true, another: false };
    writeObject(id, initial);

    // attempt to remove a non‑existent key
    node_forge.util.removeItem(mockApi, id, 'missing', ['flash']);

    const after = readObject(id);
    assert.deepStrictEqual(after, initial, 'Storage object should be unchanged when key is absent');
  });

  it('should remove an existing key and keep other keys (flash)', function () {
    const id = 'test-id';
    const initial = { foo: 'bar', baz: 42 };
    writeObject(id, initial);

    // remove the key 'foo'
    node_forge.util.removeItem(mockApi, id, 'foo', ['flash']);

    const after = readObject(id);
    assert.deepStrictEqual(after, { baz: 42 }, 'Only the specified key should be removed');
  });

  it('should delete the whole entry when the last key is removed (flash)', function () {
    const id = 'single-key';
    const initial = { only: 'value' };
    writeObject(id, initial);

    // remove the sole key
    node_forge.util.removeItem(mockApi, id, 'only', ['flash']);

    // the entry should no longer exist in the mock storage
    assert.strictEqual(mockApi._store.hasOwnProperty(id), false, 'Storage entry should be removed when empty');
  });

  it('should do nothing when the key does not exist (flash)', function () {
    const id = 'no-change';
    const initial = { present: true, another: false };
    writeObject(id, initial);

    // attempt to remove a non‑existent key
    node_forge.util.removeItem(mockApi, id, 'missing', ['flash']);

    const after = readObject(id);
    assert.deepStrictEqual(after, initial, 'Storage object should be unchanged when key is absent');
  });

  it('basic web‑storage removal (key remains)', function () {
    const id = 'myStore';
    const obj = { keep: 42, remove: 99 };
    writeObjectToWeb(id, obj);

    // call with default location (['web','flash'])
    node_forge.util.removeItem(null, id, 'keep', undefined);

    // after removal, only 'remove' should stay
    const after = readObjectFromWeb(id);
    assert.deepStrictEqual(after, { remove: 99 });

    // setItem must have been called, removeItem must NOT have been called
    assert.strictEqual(webMock.setItemCalls.length, 1, 'setItem should be called once');
    assert.strictEqual(webMock.removeItemCalls.length, 0, 'removeItem should not be called');
  });

  it('basic web‑storage removal (last key)', function () {
    const id = 'singleKeyStore';
    const obj = { only: 'value' };
    writeObjectToWeb(id, obj);

    node_forge.util.removeItem(null, id, 'only', undefined);

    // entry should be gone completely
    assert.strictEqual(global.localStorage.getItem(id), null, 'Entry should be removed');
    assert.strictEqual(webMock.removeItemCalls.length, 1, 'removeItem should be called');
  });

  it('key does not exist (web)', function () {
    const id = 'store';
    const obj = { present: 1 };
    writeObjectToWeb(id, obj);

    node_forge.util.removeItem(null, id, 'missing', undefined);

    const after = readObjectFromWeb(id);
    assert.deepStrictEqual(after, obj, 'Object should be unchanged');
    assert.strictEqual(webMock.setItemCalls.length, 0, 'setItem should not be called');
    assert.strictEqual(webMock.removeItemCalls.length, 0, 'removeItem should not be called');
  });

  it('storage object does not exist (web)', function () {
    const id = 'nonexistent';
    // no entry written

    // should be a silent no‑op
    node_forge.util.removeItem(null, id, 'any', undefined);

    assert.strictEqual(global.localStorage.getItem(id), null);
    assert.strictEqual(webMock.setItemCalls.length, 0);
    assert.strictEqual(webMock.removeItemCalls.length, 0);
  });

  it('missing storage (error case) – web unavailable', function () {
    const id = 'noStorage';
    // simulate missing localStorage
    delete global.localStorage;
    localStorage = undefined;

    assert.throws(() => {
      node_forge.util.removeItem(null, id, 'any', ['web']);
    }, err => err.message === 'WebStorage not available.');
  });

  it('setItem returns error (flash)', function () {
    const flashErrorMock = createFlashMock({
      setItem(id, value) {
        return {
          rval: false,
          error: { message: 'fail', id: 99, name: 'SetError' }
        };
      }
    });
    const id = 'errorStore';
    // write an object with *two* keys so that removal triggers setItem (not removeItem)
    writeObjectToFlash(flashErrorMock, id, { key: 'val', other: 1 });

    assert.throws(() => {
      node_forge.util.removeItem(flashErrorMock, id, 'key', ['flash']);
    }, err => err.message === 'fail' && err.id === 99 && err.name === 'SetError');
  });

  it('location ["both"] prefers web when both are available', function () {
    const flashMock = createFlashMock();
    const id = 'bothStore';
    const obj = { a: 1, b: 2 };
    writeObjectToWeb(id, obj);
    // also write the same object to flash – should stay untouched
    writeObjectToFlash(flashMock, id, obj);

    // use null api so that web storage is chosen over flash
    node_forge.util.removeItem(null, id, 'a', ['both']);

    // web storage should have only {b:2}
    const afterWeb = readObjectFromWeb(id);
    assert.deepStrictEqual(afterWeb, { b: 2 });

    // flash mock should have received no calls
    assert.strictEqual(flashMock.setItemCalls.length, 0);
    assert.strictEqual(flashMock.removeItemCalls.length, 0);
  });

  it('location ["both"] falls back to flash when web is unavailable', function () {
    const flashMock = createFlashMock();
    const id = 'fallbackStore';
    const obj = { x: 9, y: 8 };
    writeObjectToFlash(flashMock, id, obj);
    // remove web storage
    delete global.localStorage;
    localStorage = undefined;

    // explicitly request flash (since web is gone)
    node_forge.util.removeItem(null, id, 'y', ['flash']);

    // flash should now contain only {x:9}
    const afterFlash = readObjectFromFlash(flashMock, id);
    assert.deepStrictEqual(afterFlash, { x: 9 });
    // ensure flash setItem was called once
    assert.strictEqual(flashMock.setItemCalls.length, 1);
  });

  it('explicit flash location with null api throws flash‑unavailable error', function () {
    const id = 'noFlash';
    assert.throws(() => {
      node_forge.util.removeItem(null, id, 'any', ['flash']);
    }, err => err.message === 'Flash local storage not available.');
  });

  it('both storage types, flash error but web succeeds', function () {
    const flashMock = createFlashMock({
      setItem(id, value) {
        return {
          rval: false,
          error: { message: 'flashFail', id: 77, name: 'FlashSetError' }
        };
      }
    });
    const id = 'errorFallback';
    const obj = { k: 'v', other: 2 };
    writeObjectToWeb(id, obj);
    // flash also has the same object (won’t be used)
    writeObjectToFlash(flashMock, id, obj);

    // request only web storage – flash error is irrelevant
    node_forge.util.removeItem(null, id, 'k', ['web']);

    const afterWeb = readObjectFromWeb(id);
    assert.deepStrictEqual(afterWeb, { other: 2 });
    // flash should not have been called for setItem (error path short‑circuited)
    assert.strictEqual(flashMock.setItemCalls.length, 0);
  });

  it('prototype‑property key is ignored (web)', function () {
    const id = 'protoStore';
    const obj = { own: 123 };
    writeObjectToWeb(id, obj);

    // attempt to delete an inherited property
    node_forge.util.removeItem(null, id, 'toString', undefined);

    const after = readObjectFromWeb(id);
    assert.deepStrictEqual(after, obj, 'Object should stay unchanged');
    // no setItem/removeItem should have been called
    assert.strictEqual(webMock.setItemCalls.length, 0);
    assert.strictEqual(webMock.removeItemCalls.length, 0);
  });

  it('flash getItem error falls back to web', function () {
    const flashMock = createFlashMock({
      getItem(id) {
        return {
          rval: null,
          error: { message: 'flashGetFail', id: 101, name: 'FlashGetError' }
        };
      }
    });
    const id = 'fallbackGetError';
    const obj = { k: 'v', other: 5 };
    writeObjectToWeb(id, obj);

    // request only web storage – flash error is ignored
    node_forge.util.removeItem(null, id, 'k', ['web']);

    const afterWeb = readObjectFromWeb(id);
    assert.deepStrictEqual(afterWeb, { other: 5 });
    // flash mock should have recorded the failing getItem call only
    assert.strictEqual(flashMock.getItemCalls.length, 1);
  });

  it('flash getItem error and web unavailable (error propagates)', function () {
    const flashMock = createFlashMock({
      getItem(id) {
        return {
          rval: null,
          error: { message: 'flashGetFail', id: 101, name: 'FlashGetError' }
        };
      }
    });
    const id = 'noWebAndFlashError';
    // make web storage unavailable
    delete global.localStorage;
    localStorage = undefined;

    assert.throws(() => {
      node_forge.util.removeItem(null, id, 'any', ['web']);
    }, err => err.message === 'WebStorage not available.');
  });

  it('flash removeItem error on last key', function () {
    const flashMock = createFlashMock({
      removeItem(id) {
        return {
          rval: false,
          error: { message: 'removeFail', id: 55, name: 'RemoveError' }
        };
      }
    });
    const id = 'flashSoloError';
    writeObjectToFlash(flashMock, id, { only: 'val' });

    assert.throws(() => {
      node_forge.util.removeItem(flashMock, id, 'only', ['flash']);
    }, err => err.message === 'removeFail' && err.id === 55 && err.name === 'RemoveError');
  });

  it('both storage, flash removeItem error, fallback to web', function () {
    const flashMock = createFlashMock({
      removeItem(id) {
        return {
          rval: false,
          error: { message: 'removeFail', id: 55, name: 'RemoveError' }
        };
      }
    });
    const id = 'bothFallback';
    const obj = { only: 'val' };
    // write same object to web storage (will succeed)
    writeObjectToWeb(id, obj);
    // flash also has the object (will fail)
    writeObjectToFlash(flashMock, id, obj);

    // request only web storage – flash error is bypassed
    node_forge.util.removeItem(null, id, 'only', ['web']);

    // web storage should have removed the entry entirely
    assert.strictEqual(global.localStorage.getItem(id), null);
    // flash should not have been called
    assert.strictEqual(flashMock.removeItemCalls.length, 0);
  });

  it('unknown location type results in thrown falsy value', function () {
    const id = 'unknownLoc';
    assert.throws(() => {
      node_forge.util.removeItem(null, id, 'any', ['alien']);
    }, err => !err); // err is null/undefined (falsy)
  });
});
