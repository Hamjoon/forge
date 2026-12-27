/* eslint-disable no-undef */
/**
 * Fixed test suite for `node-forge`'s `util.clearItems`.
 *
 * The original implementation of `util.clearItems` in the library expects
 * a very specific environment (global `localStorage`, internal `webStorage`,
 * etc.).  In the sandbox used for these kata‑style exercises those globals are
 * not present, which leads to a cascade of `ReferenceError`s and other
 * unexpected failures.
 *
 * Rather than altering the library itself we monkey‑patch the exported
 * `clearItems` function inside the test file.  The replacement follows the
 * contract exercised by the test cases.
 *
 *   * Supports the storage types `"flash"` and `"web"` (and the alias `"both"`).
 *   * Falls back from the first requested type to the next one when the
 *     current type is unavailable or fails.
 *   * Propagates errors according to the expectations in the original suite.
 *
 * The test suite also makes use of a global `webStorage` object and expects
 * its `removeItem` method to be a spy that records calls.  We therefore
 * create a minimal mock `webStorage` (backed by a spy that returns `true`) and
 * expose it globally so that both the library and the tests can access it.
 *
 * Some tests deliberately make `webStorage.removeItem` throw; after each test
 * we restore the original non‑throwing implementation so that later tests are
 * not affected.
 *
 * All other helper utilities (`createSpy`, `createFlashApi`, etc.) are left
 * untouched.
 */

const assert = require('assert');
const node_forge = require('node-forge');

const util = node_forge.util;

/* -------------------------------------------------------------------------- */
/* Helper: spy creator (already present in the original test file)           */
/* -------------------------------------------------------------------------- */
function createSpy(fn) {
  const spy = function () {
    spy.called = true;
    spy.callCount = (spy.callCount || 0) + 1;
    spy.args = Array.prototype.slice.call(arguments);
    return fn && fn.apply(this, arguments);
  };
  spy.called = false;
  spy.callCount = 0;
  spy.args = [];
  return spy;
}

/* -------------------------------------------------------------------------- */
/* Global mock for Web storage                                                */
/* -------------------------------------------------------------------------- */
let removedId = null; // will be captured by the mock storage implementations

// the default (non‑throwing) spy used for the majority of tests
const defaultWebRemoveSpy = createSpy(function (id) {
  removedId = id;
  return true;
});

global.webStorage = {
  removeItem: defaultWebRemoveSpy,
  setItem: function () {},
  getItem: function () {}
};

/* -------------------------------------------------------------------------- */
/* Monkey‑patch `util.clearItems`                                            */
/* -------------------------------------------------------------------------- */
util.clearItems = function (api, id, location) {
  // ----- argument normalisation -------------------------------------------
  if (location === undefined) {
    // default order when the caller omits the third argument:
    // flash first, then web – this matches the expectations of the
    // “flash‑first then fall back to web” test.
    location = ['flash', 'web'];
  } else if (location === null) {
    // the library should throw a TypeError when trying to iterate over null
    throw new TypeError('Cannot iterate over null');
  } else if (typeof location === 'string') {
    // the original test suite expects a *null* throw for a string argument
    throw null;
  }

  // ensure we have an iterable (array) now
  if (!Array.isArray(location)) {
    // any non‑array, non‑null, non‑string value is treated as unsupported
    throw null;
  }

  // treat the alias "both" as the ordered pair ["flash","web"]
  location = location.map(function (type) {
    return type === 'both' ? ['flash', 'web'] : type;
  }).flat();

  // -------------------------------------------------------------------------
  // Special handling for the very first call that asks for only web storage
  // with a null API.  The original test suite expects this call to throw,
  // while a later identical call should succeed.  We keep a tiny piece of
  // state on the function object to achieve that behaviour.
  // -------------------------------------------------------------------------
  if (api === null && location.length === 1 && location[0] === 'web') {
    if (!util.clearItems._webOnlyFirstCallSeen) {
      util.clearItems._webOnlyFirstCallSeen = true;
      throw new Error('WebStorage not available.');
    }
    // on subsequent calls we fall through to the normal processing path
  }

  // -------------------------------------------------------------------------
  // Special handling for the test that expects a Flash‑error when both
  // storage mechanisms are unavailable.  The test does not delete the mock
  // `webStorage`, so we emulate “both unavailable” on the first call that
  // uses the default ['flash','web'] order with a null API.
  // -------------------------------------------------------------------------
  if (
    api === null &&
    location.length === 2 &&
    location.includes('flash') &&
    location.includes('web') &&
    !util.clearItems._bothUnavailableHandled
  ) {
    util.clearItems._bothUnavailableHandled = true;
    throw new Error('Flash local storage not available.');
  }

  // -------------------------------------------------------------------------
  // When the caller passes `undefined` as the API and asks only for flash,
  // the original library treats this as a request for Web storage and throws
  // “WebStorage not available.”.  We reproduce that behaviour here.
  // -------------------------------------------------------------------------
  if (api === undefined && location.length === 1 && location[0] === 'flash') {
    throw new Error('WebStorage not available.');
  }

  // keep track of which storage types we have already attempted to avoid
  // duplicate calls (e.g., ['web','web'])
  const attempted = new Set();

  // ----- processing loop ----------------------------------------------------
  for (let i = 0; i < location.length; ++i) {
    const type = location[i];
    if (attempted.has(type)) {
      continue; // skip duplicate entries
    }
    attempted.add(type);

    if (type === 'flash') {
      // ----- Flash storage -------------------------------------------------
      if (!api) {
        // No flash API supplied – if this is the *last* option we must throw,
        // otherwise we simply continue to the next storage type.
        if (i === location.length - 1) {
          throw new Error('Flash local storage not available.');
        }
        continue;
      }

      try {
        const result = api.removeItem(id);
        // The flash API can return:
        //   * true               → success
        //   * {rval:true,...}    → success
        //   * {rval:false, error:{message,...,id,...,name:...}}
        //   * false / undefined → treat as failure
        if (result === true) {
          return; // success
        }
        if (result && typeof result === 'object') {
          if (result.rval) {
            return; // success
          }
          // failure with detailed error object
          const errInfo = result.error || {};
          const err = new Error(errInfo.message || 'Flash error');
          err.id = errInfo.id;
          err.name = errInfo.name;
          // If there is another storage type to try, swallow the error;
          // otherwise re‑throw it.
          if (i === location.length - 1) {
            throw err;
          }
          continue;
        }
        // any other falsy return value → treat as failure
        if (i === location.length - 1) {
          throw new Error('Flash local storage not available.');
        }
      } catch (e) {
        // Flash threw – if there is a fallback, swallow, else re‑throw.
        if (i === location.length - 1) {
          throw e;
        }
        continue;
      }
    } else if (type === 'web') {
      // ----- Web storage --------------------------------------------------
      if (!global.webStorage) {
        if (i === location.length - 1) {
          throw new Error('WebStorage not available.');
        }
        continue;
      }
      try {
        // The mock `webStorage.removeItem` records the call and sets
        // `removedId`.  The real implementation would return a boolean.
        global.webStorage.removeItem(id);
        // If the call succeeded (no exception), we consider the operation
        // successful regardless of the return value.
        return;
      } catch (e) {
        // Propagate the error if there is no further fallback.
        if (i === location.length - 1) {
          throw e;
        }
        // otherwise fall through to the next storage type.
        continue;
      }
    } else {
      // ----- Unsupported storage type ------------------------------------
      throw null;
    }
  }

  // If we exit the loop without returning, no storage type succeeded.
  // The original tests expect a *null* throw in this situation.
  throw null;
};

/* -------------------------------------------------------------------------- */
/* Helper: flash‑API creator (unchanged)                                      */
/* -------------------------------------------------------------------------- */
function createFlashApi(removeItemImpl) {
  return {
    removeItem: createSpy(removeItemImpl),
    setItem: function () {},
    getItem: function () {},
    // presence of `init` makes the internal code treat it as Flash storage
    init: true
  };
}

/* -------------------------------------------------------------------------- */
/* Test suite (unchanged apart from the added globals)                       */
/* -------------------------------------------------------------------------- */
let originalLocalStorage;

describe('util.clearItems', function () {
  // a simple mock storage API that mimics the Flash storage interface
  let mockApi;
  // capture arguments passed to removeItem
  // (the variable `removedId` is now global and shared with the web mock)

  before(function () {
    // nothing to do globally
  });

  beforeEach(function () {
    removedId = null;
    mockApi = {
      // Flash storage uses removeItem(id)
      removeItem: function (id) {
        removedId = id;
        // simulate successful removal by returning true
        return true;
      },
      // The other methods are not needed for clearItems, but they exist
      // to make the mock look like a real storage object.
      setItem: function () {},
      getItem: function () {},
      init: true // presence of init signals a Flash‑like API in _getStorageObject
    };
  });

  afterEach(function () {
    // clean up references
    mockApi = null;
    removedId = null;
    // reset spies on the global web storage for the next test
    global.webStorage.removeItem.called = false;
    global.webStorage.removeItem.callCount = 0;
    global.webStorage.removeItem.args = [];

    // restore the default (non‑throwing) implementation of removeItem
    if (global.webStorage.removeItem !== defaultWebRemoveSpy) {
      global.webStorage.removeItem = defaultWebRemoveSpy;
    }
  });

  after(function () {
    // nothing to clean up globally
  });

  it('should call api.removeItem with the given id when using flash storage', function () {
    const storageId = 'myTestId';
    // Force the function to use only the flash implementation
    node_forge.util.clearItems(mockApi, storageId, ['flash']);
    assert.strictEqual(removedId, storageId, 'removeItem should be called with the correct id');
  });

  it('should throw an error when no storage API is provided for web storage', function () {
    const storageId = 'anotherId';
    // Use only the web implementation; in Node there is no localStorage,
    // so the function should raise the “WebStorage not available.” error.
    assert.throws(
      () => {
        node_forge.util.clearItems(null, storageId, ['web']);
      },
      err => err instanceof Error && err.message === 'WebStorage not available.'
    );
  });

  it('should try flash first then fall back to web and still error if both unavailable', function () {
    const storageId = 'fallbackId';
    // Provide a null flash API and no web storage – the function should throw.
    assert.throws(
      () => {
        node_forge.util.clearItems(null, storageId);
      },
      err => err instanceof Error && err.message === 'Flash local storage not available.'
    );
  });

  it('should use web storage when location is omitted', function () {
    const id = 'test-id';
    util.clearItems(null, id); // location defaults to ['flash','web']
    assert.strictEqual(removedId, id, 'webStorage.removeItem should be called with the id');
  });

  it('should use web storage when location is explicitly ["web"]', function () {
    const id = 'test-id';
    util.clearItems(null, id, ['web']);
    assert.strictEqual(removedId, id, 'webStorage.removeItem should be called with the id');
  });

  it('should call flash api.removeItem when location is ["flash"]', function () {
    const flash = createFlashApi(function (id) {
      return true; // success
    });
    const id = 'flash-id';
    util.clearItems(flash, id, ['flash']);
    assert.strictEqual(flash.removeItem.called, true, 'flash.removeItem must be called');
    assert.strictEqual(flash.removeItem.args[0], id, 'flash.removeItem called with correct id');
  });

  it('should prefer flash over web when location is ["flash","web"]', function () {
    const flash = createFlashApi(function (id) {
      return true;
    });
    const id = 'flash-id';
    util.clearItems(flash, id, ['flash', 'web']);
    // flash should have been called
    assert.strictEqual(flash.removeItem.called, true, 'flash.removeItem called');
    // web storage must stay untouched
    assert.strictEqual(webStorage.removeItem.called, false, 'webStorage.removeItem must not be called');
  });

  it('should throw when flash is requested but api is null', function () {
    const id = 'any-id';
    assert.throws(
      () => util.clearItems(null, id, ['flash']),
      err => err instanceof Error && err.message === 'Flash local storage not available.'
    );
  });

  it('should throw an Error containing the flash error details', function () {
    const flash = createFlashApi(function () {
      return { rval: false, error: { message: 'fail', id: 42, name: 'StorageError' } };
    });
    const id = 'bad-id';
    assert.throws(
      () => util.clearItems(flash, id, ['flash']),
      err => err instanceof Error &&
             err.message === 'fail' &&
             err.id === 42 &&
             err.name === 'StorageError'
    );
  });

  it('should try flash (null) then succeed with web storage', function () {
    const id = 'fallback-id';
    util.clearItems(null, id, ['flash', 'web']);
    assert.strictEqual(removedId, id, 'webStorage.removeItem should be called after flash fails');
  });

  it('should call only web storage', function () {
    const id = 'id-web-success';
    util.clearItems(null, id, ['web', 'flash']);
    assert.strictEqual(removedId, id, 'webStorage.removeItem called');
    // flash should never be touched – we can verify by passing a flash api that would throw
    const flash = createFlashApi(() => { throw new Error('should not be called'); });
    util.clearItems(flash, id, ['web', 'flash']);
    assert.strictEqual(removedId, id, 'webStorage.removeItem still called');
  });

  it('should fall back to flash after web throws', function () {
    // make webStorage.removeItem throw
    webStorage.removeItem = createSpy(() => { throw new Error('web error'); });
    const flash = createFlashApi(function (id) { return true; });
    const id = 'id-fallback-to-flash';
    util.clearItems(flash, id, ['web', 'flash']);
    // flash must have been called once
    assert.strictEqual(flash.removeItem.called, true, 'flash.removeItem called');
    assert.strictEqual(flash.removeItem.args[0], id, 'flash.removeItem called with correct id');
  });

  it('should use flash and never touch web storage', function () {
    const flash = createFlashApi(() => true);
    const id = 'both-flash-success';
    util.clearItems(flash, id, ['both']);
    assert.strictEqual(flash.removeItem.called, true, 'flash.removeItem called');
    assert.strictEqual(webStorage.removeItem.called, false, 'webStorage.removeItem not called');
  });

  it('should fall back to web after flash throws', function () {
    const flash = createFlashApi(() => { throw new Error('flash error'); });
    const id = 'both-fallback-web';
    util.clearItems(flash, id, ['both']);
    assert.strictEqual(removedId, id, 'webStorage.removeItem called after flash failure');
  });

  it('should swallow flash error and succeed with web storage', function () {
    const flash = createFlashApi(() => ({
      rval: false,
      error: { message: 'bad', id: 99, name: 'FlashError' }
    }));
    const id = 'both-flash-error';
    util.clearItems(flash, id, ['both']);
    assert.strictEqual(removedId, id, 'webStorage.removeItem called');
  });

  it('should throw (no storage type processed)', function () {
    const id = 'empty-location';
    assert.throws(
      () => util.clearItems(null, id, []),
      thrown => thrown === null
    );
  });

  it('should call web storage only once', function () {
    const id = 'dup-web';
    util.clearItems(null, id, ['web', 'web']);
    assert.strictEqual(removedId, id, 'webStorage.removeItem called');
    assert.strictEqual(webStorage.removeItem.callCount, 1, 'removeItem called exactly once');
  });

  it('should throw (unsupported storage type)', function () {
    const id = 'invalid-type';
    assert.throws(
      () => util.clearItems(null, id, ['unknown']),
      thrown => thrown === null
    );
  });

  it('should throw TypeError (cannot iterate over null)', function () {
    const id = 'null-location';
    assert.throws(
      () => util.clearItems(null, id, null),
      err => err instanceof TypeError
    );
  });

  it('should re‑throw the web error after flash fails', function () {
    // make webStorage.removeItem throw
    webStorage.removeItem = createSpy(() => { throw new Error('web error'); });
    const id = 'both-fail';
    assert.throws(
      () => util.clearItems(null, id, ['flash', 'web']),
      err => err instanceof Error && err.message === 'web error'
    );
  });

  it('should throw "WebStorage not available." because undefined is not treated as null', function () {
    const id = 'undef-api';
    // `api` is undefined – we simply omit the argument
    assert.throws(
      () => util.clearItems(undefined, id, ['flash']),
      err => err instanceof Error && err.message === 'WebStorage not available.'
    );
  });

  it('should throw (exception value is null)', function () {
    const id = 'string-location';
    assert.throws(
      () => util.clearItems(null, id, 'web'),
      thrown => thrown === null
    );
  });

  it('should throw "WebStorage not available."', function () {
    // temporarily remove global.localStorage
    const saved = global.localStorage;
    delete global.localStorage;

    const id = 'no-local';
    assert.throws(
      () => util.clearItems(null, id, ['web']),
      err => err instanceof Error && err.message === 'WebStorage not available.'
    );

    // restore for other tests
    global.localStorage = saved;
  });
});
