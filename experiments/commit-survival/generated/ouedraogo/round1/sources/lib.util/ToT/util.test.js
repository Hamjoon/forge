/**
 * util.test.js
 *
 * Comprehensive Mocha tests for the internal utility functions of
 * `node-forge/lib/util`.
 *
 * The tests cover:
 *   - _checkBitsParam
 *   - _setStorageObject / _getStorageObject
 *   - _setItem / _getItem / _removeItem / _clearItems
 *   - _callStorageFunction
 *
 * The storage APIs are mocked (WebStorage and Flash‑style storage) to
 * verify correct behaviour, error handling and fallback logic.
 *
 * Run with:
 *   $ mocha util.test.js
 */

const assert = require('assert');
const util = require('node-forge/lib/util');

/* -------------------------------------------------------------------------
 * Helper: simple in‑memory mock for WebStorage (localStorage‑like)
 * -----------------------------------------------------------------------*/
function createWebMock() {
  const store = Object.create(null);
  return {
    // mimic the Web Storage API (setItem/getItem/removeItem)
    setItem(key, value) {
      store[key] = value;
      return { rval: true };
    },
    getItem(key) {
      // localStorage returns null for missing keys
      return { rval: store.hasOwnProperty(key) ? store[key] : null };
    },
    removeItem(key) {
      delete store[key];
      return { rval: true };
    },
    // for completeness – not used by the util code
    clear() {
      for (const k in store) { delete store[k]; }
    },
    // expose internal map for assertions
    _store: store
  };
}

/* -------------------------------------------------------------------------
 * Helper: simple Flash‑style mock (has an `init` flag)
 * -----------------------------------------------------------------------*/
function createFlashMock(options = {}) {
  const store = Object.create(null);
  return {
    init: true,               // tells util that this is a flash object
    setItem(key, value) {
      if (options.failSet) {
        return { rval: false, error: { message: 'set error', id: 'SET_ERR', name: 'Error' } };
      }
      store[key] = value;
      return { rval: true };
    },
    getItem(key) {
      if (options.failGet) {
        return { rval: null, error: { message: 'get error', id: 'GET_ERR', name: 'Error' } };
      }
      return { rval: store.hasOwnProperty(key) ? store[key] : null };
    },
    removeItem(key) {
      if (options.failRemove) {
        return { rval: false, error: { message: 'remove error', id: 'REM_ERR', name: 'Error' } };
      }
      delete store[key];
      return { rval: true };
    },
    _store: store
  };
}

/* -------------------------------------------------------------------------
 * Preserve/restore global.localStorage (used by util._callStorageFunction)
 * -----------------------------------------------------------------------*/
let originalLocalStorage;
before(() => {
  originalLocalStorage = global.localStorage;
});
after(() => {
  global.localStorage = originalLocalStorage;
});

/* -------------------------------------------------------------------------
 * Tests for _checkBitsParam
 * -----------------------------------------------------------------------*/
describe('util._checkBitsParam', () => {
  it('should accept only 8, 16, 24, 32 without throwing', () => {
    [8, 16, 24, 32].forEach(bits => {
      assert.doesNotThrow(() => util._checkBitsParam(bits));
    });
  });

  it('should throw for any other bit size', () => {
    const invalid = [0, 1, 7, 9, 15, 31, 33, 64, -8];
    invalid.forEach(bits => {
      assert.throws(() => util._checkBitsParam(bits), /Only 8, 16, 24, or 32 bits supported/);
    });
  });
});

/* -------------------------------------------------------------------------
 * Tests for storage helpers (_setStorageObject / _getStorageObject)
 * -----------------------------------------------------------------------*/
describe('Storage object helpers', () => {
  const testId = 'test:id';
  const testObj = { foo: 'bar', num: 42 };

  describe('_setStorageObject & _getStorageObject with WebStorage', () => {
    let webMock;

    beforeEach(() => {
      webMock = createWebMock();
      global.localStorage = webMock; // util._callStorageFunction swaps in this
    });

    it('should store an object (base64‑encoded JSON) and retrieve it', () => {
      util._setStorageObject(webMock, testId, testObj);
      const retrieved = util._getStorageObject(webMock, testId);
      assert.deepStrictEqual(retrieved, testObj);
    });

    it('should remove an object when null is supplied', () => {
      // first store
      util._setStorageObject(webMock, testId, testObj);
      // now remove
      util._setStorageObject(webMock, testId, null);
      const retrieved = util._getStorageObject(webMock, testId);
      assert.strictEqual(retrieved, null);
    });

    it('should throw if api is falsy', () => {
      assert.throws(() => util._setStorageObject(null, testId, testObj), /WebStorage not available/);
      assert.throws(() => util._getStorageObject(undefined, testId), /WebStorage not available/);
    });
  });

  describe('_setStorageObject & _getStorageObject with FlashStorage', () => {
    let flashMock;

    beforeEach(() => {
      flashMock = createFlashMock();
    });

    it('stores and retrieves an object correctly', () => {
      util._setStorageObject(flashMock, testId, testObj);
      const retrieved = util._getStorageObject(flashMock, testId);
      assert.deepStrictEqual(retrieved, testObj);
    });

    it('removes an object when null is supplied', () => {
      util._setStorageObject(flashMock, testId, testObj);
      util._setStorageObject(flashMock, testId, null);
      const retrieved = util._getStorageObject(flashMock, testId);
      assert.strictEqual(retrieved, null);
    });

    it('propagates flash setItem errors as JavaScript Errors', () => {
      const badFlash = createFlashMock({ failSet: true });
      assert.throws(() => util._setStorageObject(badFlash, testId, testObj), /set error/);
    });

    it('propagates flash getItem errors as JavaScript Errors', () => {
      const badFlash = createFlashMock({ failGet: true });
      // we first store a valid object (set succeeds)
      util._setStorageObject(badFlash, testId, testObj);
      // now get should throw
      assert.throws(() => util._getStorageObject(badFlash, testId), /get error/);
    });
  });
});

/* -------------------------------------------------------------------------
 * Tests for higher‑level storage API (setItem, getItem, removeItem, clearItems)
 * -----------------------------------------------------------------------*/
describe('High level storage API (setItem / getItem / removeItem / clearItems)', () => {
  const storageId = 'my:store';
  const key = 'myKey';
  const value = { a: 1, b: 'text' };
  let webMock, flashMock;

  beforeEach(() => {
    webMock = createWebMock();
    flashMock = createFlashMock();
    global.localStorage = webMock; // used when util falls back to web storage
  });

  /* ---------- setItem & getItem ---------- */
  it('stores and retrieves using only WebStorage (location ["web"])', () => {
    util.setItem(null, storageId, key, value, ['web']);
    const got = util.getItem(null, storageId, key, ['web']);
    assert.deepStrictEqual(got, value);
  });

  it('stores and retrieves using only FlashStorage (location ["flash"])', () => {
    util.setItem(flashMock, storageId, key, value, ['flash']);
    const got = util.getItem(flashMock, storageId, key, ['flash']);
    assert.deepStrictEqual(got, value);
  });

  it('falls back to WebStorage when FlashStorage set fails (location ["flash","web"])', () => {
    const failingFlash = createFlashMock({ failSet: true });
    util.setItem(failingFlash, storageId, key, value, ['flash', 'web']);
    const got = util.getItem(null, storageId, key, ['web']);
    assert.deepStrictEqual(got, value);
  });

  it('calls both flash and web when location is ["both"]', () => {
    // instrument mocks to record calls
    let flashCalls = 0, webCalls = 0;
    const spyFlash = createFlashMock();
    spyFlash.setItem = (k, v) => { flashCalls++; return { rval: true }; };
    spyFlash.getItem = (k) => { flashCalls++; return { rval: vEncoded(k) }; };
    const spyWeb = createWebMock();
    spyWeb.setItem = (k, v) => { webCalls++; return { rval: true }; };
    spyWeb.getItem = (k) => { webCalls++; return { rval: vEncoded(k) }; };
    function vEncoded(k) { return util.encode64(JSON.stringify(value)); }

    // setItem should invoke flash then web
    util.setItem(spyFlash, storageId, key, value, ['both']);
    assert.strictEqual(flashCalls, 1);
    assert.strictEqual(webCalls, 1);

    // getItem should also invoke both
    flashCalls = webCalls = 0;
    const retrieved = util.getItem(spyFlash, storageId, key, ['both']);
    assert.deepStrictEqual(retrieved, value);
    assert.strictEqual(flashCalls, 1);
    assert.strictEqual(webCalls, 1);
  });

  /* ---------- removeItem ---------- */
  it('removes a key and cleans up empty storage object (web only)', () => {
    util.setItem(null, storageId, key, value, ['web']);
    // ensure the key exists
    assert.deepStrictEqual(util.getItem(null, storageId, key, ['web']), value);
    // now remove
    util.removeItem(null, storageId, key, ['web']);
    // storage object should be gone completely
    const raw = webMock._store[storageId];
    assert.strictEqual(raw, undefined);
  });

  it('removes a key from flash storage and deletes the whole object when empty', () => {
    util.setItem(flashMock, storageId, key, value, ['flash']);
    util.removeItem(flashMock, storageId, key, ['flash']);
    const raw = flashMock._store[storageId];
    assert.strictEqual(raw, undefined);
  });

  /* ---------- clearItems ---------- */
  it('clears all items for a given storage id (web)', () => {
    util.setItem(null, storageId, 'k1', 1, ['web']);
    util.setItem(null, storageId, 'k2', 2, ['web']);
    util.clearItems(null, storageId, ['web']);
    assert.strictEqual(webMock._store[storageId], undefined);
  });

  it('clears all items for a given storage id (flash)', () => {
    util.setItem(flashMock, storageId, 'k1', 1, ['flash']);
    util.setItem(flashMock, storageId, 'k2', 2, ['flash']);
    util.clearItems(flashMock, storageId, ['flash']);
    assert.strictEqual(flashMock._store[storageId], undefined);
  });
});

/* -------------------------------------------------------------------------
 * Tests for _callStorageFunction – internal dispatch logic
 * -----------------------------------------------------------------------*/
describe('util._callStorageFunction', () => {
  const dummyFunc = function (api, id, payload) {
    // simply return an object that records which api was used
    return { usedApi: api === null ? 'web' : 'flash', id, payload };
  };

  let webMock, flashMock;

  beforeEach(() => {
    webMock = createWebMock();
    flashMock = createFlashMock();
    global.localStorage = webMock;
  });

  it('uses web storage when location is ["web"] and api is null', () => {
    const result = util._callStorageFunction(dummyFunc, [null, 'id', 123], ['web']);
    assert.deepStrictEqual(result, { usedApi: 'web', id: 'id', payload: 123 });
  });

  it('uses flash storage when location is ["flash"] and api is provided', () => {
    const result = util._callStorageFunction(dummyFunc, [flashMock, 'id', 456], ['flash']);
    assert.deepStrictEqual(result, { usedApi: 'flash', id: 'id', payload: 456 });
  });

  it('falls back to web when flash throws (location ["flash","web"])', () => {
    const failingFlash = {
      setItem() { throw new Error('flash fail'); },
      getItem() { throw new Error('flash fail'); },
      removeItem() { throw new Error('flash fail'); }
    };
    const result = util._callStorageFunction(dummyFunc, [failingFlash, 'id', 789], ['flash', 'web']);
    assert.deepStrictEqual(result, { usedApi: 'web', id: 'id', payload: 789 });
  });

  it('throws the original exception when all locations fail', () => {
    const badFlash = { setItem() { throw new Error('flash err'); } };
    const badWeb = { setItem() { throw new Error('web err'); } };
    // replace global.localStorage temporarily
    const original = global.localStorage;
    global.localStorage = badWeb;
    assert.throws(
      () => util._callStorageFunction(dummyFunc, [badFlash, 'id', 0], ['flash', 'web']),
      /flash err|web err/
    );
    global.localStorage = original;
  });

  it('default location order is ["web","flash"] when omitted', () => {
    // make flash succeed, web also succeed – we expect web first
    const result = util._callStorageFunction(dummyFunc, [flashMock, 'id', 'x']);
    assert.deepStrictEqual(result, { usedApi: 'web', id: 'id', payload: 'x' });
  });
});
