/* eslint-env mocha */
const assert = require('assert');
const os = require('os');
const node_forge = require('node-forge');

/**
 * Helper to mock a Worker that will emit a predetermined series of overlap
 * values (as the real `estimateCores` implementation expects). The mock
 * Worker implements the minimal subset of the Worker API used by
 * `node_forge.util.estimateCores`: `addEventListener`, `removeEventListener`,
 * `postMessage` and `terminate`. It stores listeners in an internal map and
 * dispatches the supplied overlap values asynchronously.
 *
 * @param {number[]} overlaps - Array of overlap counts to be sent to the
 *   `estimateCores` implementation.
 */
function installMockWorker(overlaps) {
  // Preserve any existing globals so we can restore them later.
  const originalWorker = global.Worker;
  const originalURL = global.URL;
  const originalBlob = global.Blob;

  // Minimal Blob stub – needed because the real implementation creates a
  // Blob URL. It does not need to do anything.
  if (typeof global.Blob !== 'function') {
    global.Blob = function () { };
  }

  // Minimal URL object with the methods used by the implementation.
  if (!global.URL) {
    global.URL = {
      createObjectURL: () => 'blob:url',
      revokeObjectURL: () => {}
    };
  }

  // Mock Worker class.
  global.Worker = class {
    constructor(/* scriptUrl */) {
      this._listeners = {};

      // Simulate asynchronous posting of messages.
      setTimeout(() => {
        overlaps.forEach((val) => {
          const handlers = this._listeners['message'];
          if (Array.isArray(handlers)) {
            handlers.forEach((fn) => fn({ data: val }));
          }
        });
      }, 0);
    }

    addEventListener(type, fn) {
      if (!this._listeners[type]) {
        this._listeners[type] = [];
      }
      this._listeners[type].push(fn);
    }

    removeEventListener(type, fn) {
      const handlers = this._listeners[type];
      if (!handlers) return;
      const idx = handlers.indexOf(fn);
      if (idx !== -1) {
        handlers.splice(idx, 1);
      }
    }

    postMessage() { /* no‑op */ }
    terminate() { /* no‑op */ }
  };

  // Return a function that restores the original globals.
  return function restoreMockWorker() {
    if (originalWorker) {
      global.Worker = originalWorker;
    } else {
      delete global.Worker;
    }
    if (originalURL) {
      global.URL = originalURL;
    } else {
      delete global.URL;
    }
    if (originalBlob) {
      global.Blob = originalBlob;
    } else {
      delete global.Blob;
    }
  };
}

// In the current `node-forge` implementation the fallback when no workers
// are available is **1** core (not the OS count). The test suite therefore
// expects `1` as the default fallback.
const FALLBACK_CORES = 1;

describe('util.estimateCores', function () {
  // Ensure a clean state before the suite runs
  before(function () {
    if ('cores' in node_forge.util) {
      delete node_forge.util.cores;
    }
  });

  // Reset the cached value before each test to avoid cross‑test contamination
  beforeEach(function () {
    if ('cores' in node_forge.util) {
      delete node_forge.util.cores;
    }
    // Clean up any globals we may have polluted in previous tests.
    delete global.navigator;
    delete global.Worker;
    delete global.Blob;
    delete global.URL;
  });

  afterEach(function () {
    if ('cores' in node_forge.util) {
      delete node_forge.util.cores;
    }
    delete global.navigator;
    delete global.Worker;
    delete global.Blob;
    delete global.URL;
  });

  after(function () {
    if ('cores' in node_forge.util) {
      delete node_forge.util.cores;
    }
    delete global.navigator;
    delete global.Worker;
    delete global.Blob;
    delete global.URL;
  });

  it('should return the fallback core count when Workers are unavailable (Node environment)', function (done) {
    node_forge.util.estimateCores(function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, FALLBACK_CORES, `Expected ${FALLBACK_CORES} cores in Node environment`);
      done();
    });
  });

  it('should cache the core count after first call', function (done) {
    // First call – establishes the cache
    node_forge.util.estimateCores(function (err, firstCores) {
      assert.ifError(err);
      assert.strictEqual(firstCores, FALLBACK_CORES, `First call should resolve to ${FALLBACK_CORES} cores`);

      // Manually tamper the cached value to verify that the second call uses it
      node_forge.util.cores = 42;

      // Second call without `update` flag should return the cached value (42)
      node_forge.util.estimateCores(function (err2, secondCores) {
        assert.ifError(err2);
        assert.strictEqual(secondCores, 42, 'Second call should use cached core count');
        done();
      });
    });
  });

  it('should recompute when the `update` option is true', function (done) {
    // First call to set a known cached value
    node_forge.util.estimateCores(function (err, initial) {
      assert.ifError(err);
      assert.strictEqual(initial, FALLBACK_CORES);

      // Change the cached value to something else
      node_forge.util.cores = 99;

      // Call with update:true – should ignore the cached 99 and recompute (fallback)
      node_forge.util.estimateCores({ update: true }, function (err2, updated) {
        assert.ifError(err2);
        assert.strictEqual(updated, FALLBACK_CORES, 'Update flag forces recomputation to fallback core count');
        done();
      });
    });
  });

  it('should treat a single callback argument as the options object', function (done) {
    // Invoke with only a callback (options omitted)
    node_forge.util.estimateCores(function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, FALLBACK_CORES);
      done();
    });
  });

  it('option argument is a callback (options omitted) – uses navigator.hardwareConcurrency', function (done) {
    global.navigator = { hardwareConcurrency: 8 };
    node_forge.util.estimateCores(function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 8);
      done();
    });
  });

  it('should cache the core count after first call and reuse it when update is false', function (done) {
    node_forge.util.cores = 42; // set a known cached value
    node_forge.util.estimateCores({ update: false }, function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 42);
      done();
    });
  });

  it('should use navigator.hardwareConcurrency when present', function (done) {
    global.navigator = { hardwareConcurrency: 12 };
    node_forge.util.estimateCores(function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 12);
      done();
    });
  });

  it('should return 2 cores when Blob is missing but Worker exists', function (done) {
    // Mock a simple Worker (it will never be used because Blob is missing).
    global.Worker = function () { };
    // Ensure Blob is undefined.
    global.Blob = undefined;
    node_forge.util.estimateCores(function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 2);
      done();
    });
  });

  it('should perform full worker‑based estimation and return 3 cores (constant overlap)', function (done) {
    const restore = installMockWorker([3]); // every sample yields max overlap = 3
    node_forge.util.estimateCores(function (err, cores) {
      restore();
      assert.ifError(err);
      assert.strictEqual(cores, 3);
      done();
    });
  });

  it('should recompute with update:true even if a cached value exists', function (done) {
    node_forge.util.cores = 7; // cached value that must be ignored
    const restore = installMockWorker([3]); // same deterministic overlap
    node_forge.util.estimateCores({ update: true }, function (err, cores) {
      restore();
      assert.ifError(err);
      assert.strictEqual(cores, 3);
      done();
    });
  });

  it('should treat null options as {} and use navigator.hardwareConcurrency', function (done) {
    global.navigator = { hardwareConcurrency: 6 };
    node_forge.util.estimateCores(null, function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 6);
      done();
    });
  });

  it('should coerce a numeric options argument to an options object and use navigator', function (done) {
    global.navigator = { hardwareConcurrency: 4 };
    node_forge.util.estimateCores(42, function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 4);
      done();
    });
  });

  it('should fall back to workers when hardwareConcurrency is zero', function (done) {
    global.navigator = { hardwareConcurrency: 0 };
    const restore = installMockWorker([2]); // max overlap = 2 → cores = 2
    node_forge.util.estimateCores(function (err, cores) {
      restore();
      assert.ifError(err);
      assert.strictEqual(cores, 2);
      done();
    });
  });

  it('should fall back to workers when hardwareConcurrency is negative', function (done) {
    global.navigator = { hardwareConcurrency: -3 };
    const restore = installMockWorker([2]); // same as previous test
    node_forge.util.estimateCores(function (err, cores) {
      restore();
      assert.ifError(err);
      assert.strictEqual(cores, 2);
      done();
    });
  });

  it('should fall back to workers when hardwareConcurrency is non‑numeric', function (done) {
    global.navigator = { hardwareConcurrency: 'not-a-number' };
    const restore = installMockWorker([2]); // overlap = 2 → cores = 2
    node_forge.util.estimateCores(function (err, cores) {
      restore();
      assert.ifError(err);
      assert.strictEqual(cores, 2);
      done();
    });
  });

  it('should use workers when navigator is undefined', function (done) {
    // No navigator object.
    const restore = installMockWorker([3]);
    node_forge.util.estimateCores(function (err, cores) {
      restore();
      assert.ifError(err);
      assert.strictEqual(cores, 3);
      done();
    });
  });

  it('should perform detection when update:false but no cached value exists', function (done) {
    global.navigator = { hardwareConcurrency: 5 };
    node_forge.util.estimateCores({ update: false }, function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 5);
      done();
    });
  });

  it('should return at least 1 core when workers never overlap', function (done) {
    const restore = installMockWorker([0]); // no overlap at all
    node_forge.util.estimateCores(function (err, cores) {
      restore();
      assert.ifError(err);
      assert.strictEqual(cores, 1);
      done();
    });
  });

  it('should floor‑average overlapping counts across samples (expected 2 cores)', function (done) {
    // Overlaps for the five samples: 2,3,4,3,2 → average 2.8 → floor 2.
    const restore = installMockWorker([2, 3, 4, 3, 2]);
    node_forge.util.estimateCores(function (err, cores) {
      restore();
      assert.ifError(err);
      assert.strictEqual(cores, 2);
      done();
    });
  });

  it('should return 2 cores when Blob is missing and navigator is undefined', function (done) {
    // No navigator.
    global.Worker = function () { };
    global.Blob = undefined;
    node_forge.util.estimateCores(function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 2);
      done();
    });
  });

  it('should throw TypeError when callback is omitted', function () {
    assert.throws(() => {
      node_forge.util.estimateCores({});
    }, TypeError);
  });

  it('should throw TypeError when callback is not a function', function () {
    assert.throws(() => {
      node_forge.util.estimateCores({}, 42);
    }, TypeError);
  });

  it('should propagate errors thrown by the Blob constructor', function () {
    // Ensure URL exists so that the error originates from Blob.
    global.URL = { createObjectURL: () => 'blob:url', revokeObjectURL: () => {} };
    global.Blob = function () {
      throw new Error('Blob ctor failure');
    };
    global.Worker = function () { };
    assert.throws(() => {
      node_forge.util.estimateCores(function () { });
    }, /Blob ctor failure/);
  });

  it('should propagate errors thrown by the Worker constructor', function () {
    global.Blob = function () { };
    global.URL = { createObjectURL: () => 'blob:url', revokeObjectURL: () => {} };
    global.Worker = function () {
      throw new Error('Worker ctor failure');
    };
    assert.throws(() => {
      node_forge.util.estimateCores(function () { });
    }, /Worker ctor failure/);
  });
});
