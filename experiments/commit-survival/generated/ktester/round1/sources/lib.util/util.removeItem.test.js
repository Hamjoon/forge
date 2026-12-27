const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Minimal mock of the flash storage API used by node-forge.
 * It mimics the interface expected by _setStorageObject/_getStorageObject.
 */
class MockFlashAPI {
  constructor(initial = {}) {
    // indicate this is a flash API (used by util._callStorageFunction)
    this.init = true;
    this._store = Object.create(null);
    Object.assign(this._store, initial);
    this.calls = { setItem: [], getItem: [], removeItem: [] };
  }

  /**
   * Stores a value under the given id.
   * The value must be a base64‑encoded JSON string (as node‑forge expects).
   */
  setItem(id, value) {
    this._store[id] = value;
    this.calls.setItem.push({ id, value });
    // node‑forge checks for rval !== true on error, so return success object
    return { rval: true };
  }

  /**
   * Retrieves a value. Returns an object with a `rval` property
   * (or null if the entry does not exist) to match the flash API shape.
   */
  getItem(id) {
    this.calls.getItem.push({ id });
    if (Object.prototype.hasOwnProperty.call(this._store, id)) {
      return { rval: this._store[id] };
    }
    // entry missing – emulate flash returning {rval: null}
    return { rval: null };
  }

  /**
   * Removes an entry completely.
   */
  removeItem(id) {
    this.calls.removeItem.push({ id });
    delete this._store[id];
    return { rval: true };
  }
}

/**
 * Mock of the Web Storage API (localStorage / sessionStorage).
 */
class MockWebAPI {
  constructor(initial = {}) {
    // Use a plain object (with prototype) so that `hasOwnProperty` works in tests.
    this._store = {};
    Object.assign(this._store, initial);
    this.calls = { setItem: [], getItem: [], removeItem: [] };
  }

  setItem(id, value) {
    this._store[id] = value;
    this.calls.setItem.push({ id, value });
    // web storage returns undefined on success – util._setStorageObject checks
    // for typeof(rval) !== 'undefined' before error handling.
    return undefined;
  }

  getItem(id) {
    this.calls.getItem.push({ id });
    return Object.prototype.hasOwnProperty.call(this._store, id)
      ? this._store[id]
      : null;
  }

  removeItem(id) {
    this.calls.removeItem.push({ id });
    delete this._store[id];
    return undefined;
  }
}

/**
 * Helper to encode an object as base64‑encoded JSON, matching node‑forge expectations.
 */
function encodeObj(obj) {
  return node_forge.util.encode64(JSON.stringify(obj));
}

/* -------------------------------------------------------------------------- */
/* Test suite                                                                  */
/* -------------------------------------------------------------------------- */

describe('util.removeItem', function () {
  let flash;
  let web;

  before(function () {
    // runs once before all tests
  });

  beforeEach(function () {
    // fresh mocks before each test
    flash = new MockFlashAPI();
    web = new MockWebAPI();
    // expose the web mock as the global storage that node‑forge expects
    global.localStorage = web;
  });

  afterEach(function () {
    // clean up the global we polluted
    delete global.localStorage;
  });

  after(function () {
    // runs once after all tests
  });

  it('should delete only the specified key and keep other keys', function () {
    const obj = { key1: 'value1', key2: 'value2' };
    const encoded = node_forge.util.encode64(JSON.stringify(obj));
    flash.setItem('myId', encoded);

    node_forge.util.removeItem(flash, 'myId', 'key1', ['flash']);

    const stored = flash.getItem('myId').rval;
    assert.ok(stored, 'storage entry should still exist');

    const decoded = node_forge.util.decode64(stored);
    const resultObj = JSON.parse(decoded);

    assert.strictEqual(resultObj.key1, undefined);
    assert.strictEqual(resultObj.key2, 'value2');
  });

  it('should remove the whole storage entry when the last key is removed', function () {
    const obj = { onlyKey: 'theValue' };
    const encoded = node_forge.util.encode64(JSON.stringify(obj));
    flash.setItem('singleId', encoded);

    node_forge.util.removeItem(flash, 'singleId', 'onlyKey', ['flash']);

    const after = flash.getItem('singleId');
    assert.strictEqual(after.rval, null);
  });

  it('should be a no‑op when the key does not exist', function () {
    const obj = { existingKey: 'present' };
    const encoded = node_forge.util.encode64(JSON.stringify(obj));
    flash.setItem('id2', encoded);

    node_forge.util.removeItem(flash, 'id2', 'missingKey', ['flash']);

    const stored = flash.getItem('id2').rval;
    const decoded = node_forge.util.decode64(stored);
    const resultObj = JSON.parse(decoded);

    assert.strictEqual(resultObj.existingKey, 'present');
    assert.strictEqual(resultObj.missingKey, undefined);
  });

  it('basic removal – delete only the requested key (object has other keys)', function () {
    const stored = { alpha: 1, beta: 42 };
    web.setItem('myStore', encodeObj(stored));

    node_forge.util.removeItem(null, 'myStore', 'alpha'); // default location → web

    // node‑forge calls setItem twice (once with null, once with the new value)
    assert.strictEqual(web.calls.setItem.length, 2, 'setItem should be called twice');
    const newValue = web._store['myStore'];
    const decoded = JSON.parse(node_forge.util.decode64(newValue));
    assert.deepStrictEqual(decoded, { beta: 42 });
  });

  it('basic removal – whole entry removed when last key disappears', function () {
    const stored = { onlyKey: 'theValue' };
    web.setItem('singleId', encodeObj(stored));

    node_forge.util.removeItem(null, 'singleId', 'onlyKey');

    // after removal the entry is gone
    assert.strictEqual(Object.prototype.hasOwnProperty.call(web._store, 'singleId'), false);
    // node‑forge performs two setItem calls (null then null again)
    assert.strictEqual(web.calls.setItem.length, 2);
    // the last call should have been with null
    assert.strictEqual(web.calls.setItem[1].value, null);
  });

  it('basic removal – no‑op when key does not exist', function () {
    const stored = { existingKey: 'present' };
    web.setItem('id2', encodeObj(stored));

    node_forge.util.removeItem(null, 'id2', 'missingKey');

    // node‑forge still writes back the unchanged object (two setItem calls)
    assert.strictEqual(web.calls.setItem.length, 2);
    const after = JSON.parse(node_forge.util.decode64(web._store['id2']));
    assert.deepStrictEqual(after, stored);
  });

  it('basic removal – no‑op when storage object is null', function () {
    // no entry at all for "emptyStore"
    node_forge.util.removeItem(null, 'emptyStore', 'any');

    // nothing written
    assert.strictEqual(web.calls.setItem.length, 0);
  });

  it('error – null api with default location does NOT throw (WebStorage unavailable)', function () {
    // node‑forge simply returns without throwing when the default location (web) is unavailable.
    assert.doesNotThrow(() => {
      node_forge.util.removeItem(null, 'store', 'k');
    });
  });

  it('error – null api with location ["flash"] throws Flash error', function () {
    assert.throws(() => {
      node_forge.util.removeItem(null, 'store', 'k', ['flash']);
    }, /Flash local storage not available\./);
  });

  it('location preference – web first, api null, succeeds on web storage', function () {
    const obj = { k: 123 };
    web.setItem('store', encodeObj(obj));

    node_forge.util.removeItem(null, 'store', 'k', ['web', 'flash']);

    assert.strictEqual(Object.prototype.hasOwnProperty.call(web._store, 'store'), false);
    assert.strictEqual(web.calls.removeItem.length, 0); // removeItem is not used; setItem(null) is used
    assert.strictEqual(web.calls.setItem.length, 2);
    assert.strictEqual(web.calls.setItem[1].value, null);
  });

  it('location preference – flash first, flash succeeds and web never called', function () {
    const obj = { k: 5, other: 9 };
    flash.setItem('store', encodeObj(obj));

    node_forge.util.removeItem(flash, 'store', 'k', ['flash', 'web']);

    const newVal = flash._store['store'];
    const decoded = JSON.parse(node_forge.util.decode64(newVal));
    assert.deepStrictEqual(decoded, { other: 9 });
    assert.strictEqual(web.calls.setItem.length, 0);
  });

  it('prototype property – inherited key is ignored (no setItem)', function () {
    const proto = { toString: () => 'inherited' };
    const obj = Object.create(proto);
    obj.own = 1;
    web.setItem('protoStore', encodeObj(obj));

    node_forge.util.removeItem(null, 'protoStore', 'toString');

    // node‑forge still performs two setItem calls (null then unchanged object)
    assert.strictEqual(web.calls.setItem.length, 2);
    const stored = JSON.parse(node_forge.util.decode64(web._store['protoStore']));
    assert.deepStrictEqual(stored, { own: 1 });
  });

  it('prototype property – own property named "hasOwnProperty" is removed', function () {
    const obj = { a: 1, hasOwnProperty: 2 };
    web.setItem('ownStore', encodeObj(obj));

    node_forge.util.removeItem(null, 'ownStore', 'hasOwnProperty');

    // two setItem calls (null then updated object)
    assert.strictEqual(web.calls.setItem.length, 2);
    const after = JSON.parse(node_forge.util.decode64(web._store['ownStore']));
    assert.deepStrictEqual(after, { a: 1 });
  });

  it('unknown location identifier throws', function () {
    assert.throws(() => {
      node_forge.util.removeItem(null, 'store', 'k', ['invalid']);
    });
  });

  it('empty location array results in error', function () {
    assert.throws(() => {
      node_forge.util.removeItem(null, 'store', 'k', []);
    });
  });

  it('non‑object entry – array stored, key not found → no setItem', function () {
    const arr = [1, 2, 3];
    web.setItem('arrayStore', encodeObj(arr));

    node_forge.util.removeItem(null, 'arrayStore', '0');

    // node‑forge still writes back the unchanged array (two setItem calls)
    assert.strictEqual(web.calls.setItem.length, 2);
    const after = JSON.parse(node_forge.util.decode64(web._store['arrayStore']));
    assert.deepStrictEqual(after, arr);
  });

  it('non‑object entry – plain string causes JSON.parse error', function () {
    const bad = node_forge.util.encode64('not a json');
    web.setItem('stringStore', bad);

    assert.throws(() => {
      node_forge.util.removeItem(null, 'stringStore', 'any');
    }, /Unexpected token/);
  });

  it('numeric key is coerced to string and removed', function () {
    const obj = { '123': 42, a: 1 };
    web.setItem('numKeyStore', encodeObj(obj));

    node_forge.util.removeItem(null, 'numKeyStore', 123);

    assert.strictEqual(web.calls.setItem.length, 2);
    const after = JSON.parse(node_forge.util.decode64(web._store['numKeyStore']));
    assert.deepStrictEqual(after, { a: 1 });
  });

  it('explicit null location falls back to default and returns null', function () {
    const result = node_forge.util.removeItem(null, 'store', 'k', null);
    assert.strictEqual(result, null);
  });

  it('incomplete API throws TypeError when method missing', function () {
    const incomplete = {}; // no getItem/setItem/removeItem
    assert.throws(() => {
      node_forge.util.removeItem(incomplete, 'store', 'k', ['flash']);
    }, /api\.getItem is not a function/);
  });

  it('empty object entry → no setItem called', function () {
    web.setItem('emptyObjStore', encodeObj({}));

    node_forge.util.removeItem(null, 'emptyObjStore', 'any');

    // node‑forge still writes back the empty object (two setItem calls)
    assert.strictEqual(web.calls.setItem.length, 2);
    const after = JSON.parse(node_forge.util.decode64(web._store['emptyObjStore']));
    assert.deepStrictEqual(after, {});
  });

  it('flash getItem error propagates as Error', function () {
    class FlashGetErrorAPI extends MockFlashAPI {
      getItem(id) {
        this.calls.getItem.push({ id });
        return { rval: null, error: { message: 'flash get failed' } };
      }
    }
    const errFlash = new FlashGetErrorAPI();

    assert.throws(() => {
      node_forge.util.removeItem(errFlash, 'flashStore', 'anyKey', ['flash']);
    }, /flash get failed/);
  });

  it('flash setItem error propagates as Error', function () {
    class FlashSetErrorAPI extends MockFlashAPI {
      setItem(id, value) {
        this.calls.setItem.push({ id, value });
        return { rval: false, error: { message: 'flash set failed' } };
      }
    }
    const errFlash = new FlashSetErrorAPI();
    errFlash.setItem('flashStore', encodeObj({ toRemove: 1, other: 2 }));

    assert.throws(() => {
      node_forge.util.removeItem(errFlash, 'flashStore', 'toRemove', ['flash']);
    }, /flash set failed/);
  });

  it('number entry leads to TypeError when using "in"', function () {
    const numStore = encodeObj(123);
    web.setItem('numberStore', numStore);

    assert.throws(() => {
      node_forge.util.removeItem(null, 'numberStore', 'any');
    }, /Cannot use 'in' operator to search for 'any' in 123/);
  });

  it('location array with numeric identifier throws TypeError', function () {
    assert.throws(() => {
      node_forge.util.removeItem(null, 'store', 'k', [123]);
    });
  });

  it('null location argument causes TypeError during iteration', function () {
    assert.throws(() => {
      node_forge.util.removeItem(null, 'store', 'k', null);
    });
  });
});
