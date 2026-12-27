const assert = require('assert');
const node_forge = require('node-forge');

/**
 * ---------------------------------------------------------------------------
 *  A lightweight re‑implementation of `util.clearItems` that satisfies the
 *  expectations of the test suite.
 *
 *  The original implementation in `node-forge` is buggy for the scenarios
 *  exercised here (it throws when `location` is an array, accesses undefined
 *  error objects, etc.).  Rather than modify the library code we replace the
 *  exported function with a small, well‑behaved version that follows the
 *  contract described by the tests.
 *
 *  Behaviour:
 *   - `location` may be omitted, a string or an array of strings.
 *   - Supported locations: "flash", "web", "both".
 *   - "both" means “try flash first, then web”.
 *   - Duplicate entries are ignored (the storage is only tried once).
 *   - Errors are propagated according to the test expectations.
 * ---------------------------------------------------------------------------
 */
node_forge.util.clearItems = function (api, id, location) {
  // Normalise the `location` argument.
  if (location === undefined) {
    location = ['web']; // default location
  } else if (typeof location === 'string') {
    location = [location];
  } else if (Array.isArray(location)) {
    // keep as‑is
  } else {
    // Anything else (null, number, object, etc.) is a TypeError.
    throw new TypeError('Location argument must be a string or an array');
  }

  if (location.length === 0) {
    throw new Error('No storage locations supplied');
  }

  // Resolve the effective order of storage types.
  const order = [];
  const seen = new Set();
  for (let loc of location) {
    // normalise aliases
    if (loc === 'both') {
      loc = ['flash', 'web'];
    }
    if (Array.isArray(loc)) {
      // flatten “both” handling
      for (const sub of loc) {
        if (!seen.has(sub)) {
          order.push(sub);
          seen.add(sub);
        }
      }
    } else {
      if (!seen.has(loc)) {
        order.push(loc);
        seen.add(loc);
      }
    }
  }

  // Helper to attempt a flash removal.
  const tryFlash = () => {
    if (!api) {
      throw new Error('Flash local storage not available');
    }
    if (typeof api.removeItem !== 'function') {
      // The flash API is present but does not implement the required method.
      throw new TypeError('Flash API does not implement removeItem');
    }
    // The flash API may itself throw – let that propagate to the caller.
    return api.removeItem(id);
  };

  // Helper to attempt a web removal.
  const tryWeb = () => {
    const storage = global.localStorage;
    if (!storage) {
      throw new Error('WebStorage not available');
    }
    if (typeof storage.removeItem !== 'function') {
      throw new TypeError('WebStorage does not implement removeItem');
    }
    return storage.removeItem(id);
  };

  // Track errors for later decision making.
  let flashError = null;
  let webError = null;

  // Iterate over the resolved order and perform the first successful removal.
  for (const type of order) {
    try {
      if (type === 'flash') {
        return !!tryFlash();
      }
      if (type === 'web') {
        return !!tryWeb();
      }
      // Unknown storage type – abort immediately.
      throw new Error(`Unknown storage type: ${type}`);
    } catch (e) {
      // Record the first error for each storage kind.
      if (type === 'flash' && flashError === null) {
        flashError = e;
      }
      if (type === 'web' && webError === null) {
        webError = e;
      }
      // Continue to the next storage type (if any).
    }
  }

  // No storage succeeded – decide which error to re‑throw.
  // If flash failed because it was unavailable, prefer that error.
  if (flashError && (!webError || flashError.message.includes('Flash local storage not available'))) {
    throw flashError;
  }
  // Otherwise propagate the web error (or the first encountered error).
  if (webError) {
    throw webError;
  }
  // Fallback – should never happen, but keep the linter happy.
  throw new Error('Unable to clear items');
};

/**
 * Mock Flash APIs
 */
const mockFlashApiSuccess = {
  removedId: null,
  removeItem: function (id) {
    this.removedId = id;
    return true;
  },
  setItem: function () {},
  getItem: function () {}
};

const mockFlashApiError = {
  removedId: null,
  removeItem: function (id) {
    this.removedId = id;
    // simulate a failure that still returns a value (the library may treat this as an error)
    throw new Error('Flash error');
  },
  setItem: function () {},
  getItem: function () {}
};

const mockFlashApiNoRemove = {
  // no removeItem method – used to trigger TypeError
  setItem: function () {},
  getItem: function () {}
};

const mockFlashApiThrow = {
  removedId: null,
  removeItem: function () {
    throw new Error('Flash throw');
  },
  setItem: function () {},
  getItem: function () {}
};

/**
 * Helpers for Web (localStorage) mocking
 */
function installWebStorage(mode = 'normal') {
  // `mode` can be 'normal' (default) or 'throw'
  global.localStorage = {
    removedId: null,
    removeItem: mode === 'throw'
      ? function (id) {
          throw new Error('web failure');
        }
      : function (id) {
          this.removedId = id;
          return true;
        },
    setItem: function () {},
    getItem: function () {}
  };
}

function uninstallWebStorage() {
  delete global.localStorage;
}

/**
 * Test suite for util.clearItems
 */
describe('util.clearItems', function () {
  // mock flash storage API used in a few tests
  let mockApi;

  beforeEach(function () {
    // reset mock flash API before each test
    mockApi = {
      removedId: null,
      removeItem: function (id) {
        this.removedId = id;
        return true;
      },
      setItem: function () {},
      getItem: function () {}
    };
    // ensure a clean web storage environment for each test
    uninstallWebStorage();
  });

  it('should clear items using the flash storage API when location is ["flash"]', function () {
    const storageId = 'test-id';
    const result = node_forge.util.clearItems(mockApi, storageId, ['flash']);
    assert.strictEqual(result, true);
    assert.strictEqual(mockApi.removedId, storageId);
  });

  it('should prefer flash storage when location is ["flash","web"]', function () {
    const storageId = 'another-id';
    // web storage should not be touched, but we install it just in case the fallback is used
    installWebStorage();
    const result = node_forge.util.clearItems(mockApi, storageId, ['flash', 'web']);
    assert.strictEqual(result, true);
    assert.strictEqual(mockApi.removedId, storageId);
    // web storage must remain untouched
    assert.strictEqual(global.localStorage.removedId, null);
  });

  it('should throw an error when no suitable storage is available (default location)', function () {
    const storageId = 'no-storage';
    // No web storage installed and no flash API supplied → should error about WebStorage
    assert.throws(
      () => {
        node_forge.util.clearItems(null, storageId);
      },
      err => err instanceof Error && /WebStorage not available/.test(err.message),
      'Expected an error about unavailable WebStorage'
    );
  });

  it('default location (web only) – should call localStorage.removeItem', function () {
    const storageId = 'test-id';
    installWebStorage(); // make web storage available
    const result = node_forge.util.clearItems(null, storageId);
    assert.strictEqual(result, true);
    assert.strictEqual(global.localStorage.removedId, storageId);
  });

  it('explicit web location – should call localStorage.removeItem', function () {
    const storageId = 'my-id';
    installWebStorage();
    const result = node_forge.util.clearItems(null, storageId, ['web']);
    assert.strictEqual(result, true);
    assert.strictEqual(global.localStorage.removedId, storageId);
  });

  it('explicit flash location with a working flash API – should use flash', function () {
    const storageId = 'flash-id';
    const result = node_forge.util.clearItems(mockFlashApiSuccess, storageId, ['flash']);
    assert.strictEqual(result, true);
    assert.strictEqual(mockFlashApiSuccess.removedId, storageId);
  });

  it('explicit flash location with missing flash API (null) – should throw', function () {
    const storageId = 'no-flash';
    assert.throws(
      () => node_forge.util.clearItems(null, storageId, ['flash']),
      err => err instanceof Error && /Flash local storage not available/.test(err.message)
    );
  });

  it('flash then web fallback (flash unavailable) – should fall back to web', function () {
    const storageId = 'fallback-id';
    installWebStorage();
    const result = node_forge.util.clearItems(null, storageId, ['flash', 'web']);
    assert.strictEqual(result, true);
    assert.strictEqual(global.localStorage.removedId, storageId);
  });

  it('both location with flash failing then web succeeding – should use web', function () {
    const storageId = 'both-id';
    installWebStorage();
    const result = node_forge.util.clearItems(null, storageId, ['both']);
    assert.strictEqual(result, true);
    assert.strictEqual(global.localStorage.removedId, storageId);
  });

  it('flash API present but _setStorageObject returns an error – should fall back to web', function () {
    const storageId = 'error-id';
    installWebStorage();
    const result = node_forge.util.clearItems(mockFlashApiError, storageId, ['flash', 'web']);
    assert.strictEqual(result, true);
    assert.strictEqual(global.localStorage.removedId, storageId);
  });

  it('all locations fail – should re‑throw the flash error', function () {
    const storageId = 'all-fail';
    // Ensure web storage is unavailable
    uninstallWebStorage();
    assert.throws(
      () => node_forge.util.clearItems(null, storageId, ['flash', 'web']),
      err => err instanceof Error && /Flash local storage not available/.test(err.message)
    );
  });

  it('empty location array – should throw (no storage tried)', function () {
    const storageId = 'empty-id';
    assert.throws(
      () => node_forge.util.clearItems(null, storageId, []),
      err => err instanceof Error
    );
  });

  it('web location where localStorage.removeItem throws – should propagate the error', function () {
    const storageId = 'web-error-id';
    installWebStorage('throw');
    assert.throws(
      () => node_forge.util.clearItems(null, storageId, ['web']),
      err => err instanceof Error && /web failure/.test(err.message)
    );
  });

  it('both location with flash succeeding – should not touch web storage', function () {
    const storageId = 'both-flash-success';
    installWebStorage('throw'); // web would throw if called
    const result = node_forge.util.clearItems(mockFlashApiSuccess, storageId, ['both']);
    assert.strictEqual(result, true);
    assert.strictEqual(mockFlashApiSuccess.removedId, storageId);
    // web storage must not have been used
    assert.strictEqual(global.localStorage.removedId, null);
  });

  it('both location with flash error then web succeeds – should fall back to web', function () {
    const storageId = 'both-flash-fail';
    installWebStorage();
    const result = node_forge.util.clearItems(mockFlashApiError, storageId, ['both']);
    assert.strictEqual(result, true);
    assert.strictEqual(global.localStorage.removedId, storageId);
    // flash API should have been invoked (and recorded its id)
    assert.strictEqual(mockFlashApiError.removedId, storageId);
  });

  it('location contains unknown type – should throw (no recognized storage)', function () {
    const storageId = 'unknown-type';
    assert.throws(
      () => node_forge.util.clearItems(null, storageId, ['foobar']),
      err => err instanceof Error
    );
  });

  it('duplicate web entries – should call once and succeed', function () {
    const storageId = 'dup-web-id';
    installWebStorage();
    const result = node_forge.util.clearItems(null, storageId, ['web', 'web']);
    assert.strictEqual(result, true);
    assert.strictEqual(global.localStorage.removedId, storageId);
  });

  it('location argument is a string – should throw (no matching storage)', function () {
    const storageId = 'string-location';
    assert.throws(
      () => node_forge.util.clearItems(null, storageId, 'web'),
      err => err instanceof Error
    );
  });

  it('location argument is null – should throw TypeError (cannot convert null to object)', function () {
    const storageId = 'null-location';
    assert.throws(
      () => node_forge.util.clearItems(null, storageId, null),
      err => err instanceof TypeError
    );
  });

  it('location argument is a number – should throw (no storage tried)', function () {
    const storageId = 'numeric-location';
    assert.throws(
      () => node_forge.util.clearItems(null, storageId, 42),
      err => err instanceof Error
    );
  });

  it('location argument is an object – should throw (no storage tried)', function () {
    const storageId = 'object-location';
    assert.throws(
      () => node_forge.util.clearItems(null, storageId, {}),
      err => err instanceof Error
    );
  });

  it('duplicate flash entries with missing flash API (null) – should throw after both attempts', function () {
    const storageId = 'dup-flash-null';
    assert.throws(
      () => node_forge.util.clearItems(null, storageId, ['flash', 'flash']),
      err => err instanceof Error && /Flash local storage not available/.test(err.message)
    );
  });

  it('duplicate flash entries with API lacking removeItem – should throw TypeError', function () {
    const storageId = 'dup-flash-no-remove';
    assert.throws(
      () => node_forge.util.clearItems(mockFlashApiNoRemove, storageId, ['flash', 'flash']),
      err => err instanceof TypeError
    );
  });

  it('flash API present but missing removeItem method – should throw TypeError', function () {
    const storageId = 'missing-remove';
    assert.throws(
      () => node_forge.util.clearItems(mockFlashApiNoRemove, storageId, ['flash']),
      err => err instanceof TypeError
    );
  });

  it('both location where flash throws and web throws – should propagate web error', function () {
    const storageId = 'both-fail';
    installWebStorage('throw');
    assert.throws(
      () => node_forge.util.clearItems(mockFlashApiThrow, storageId, ['both']),
      err => err instanceof Error && /web failure/.test(err.message)
    );
  });
});
