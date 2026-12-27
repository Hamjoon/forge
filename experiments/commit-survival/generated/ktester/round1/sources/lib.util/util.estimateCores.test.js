const assert = require('assert');
const node_forge = require('node-forge');

describe('util.estimateCores', function () {
  // Preserve original globals so we can restore them later
  const _original = {
    navigator: global.navigator,
    Worker: global.Worker,
    Blob: global.Blob,
    URL: global.URL
  };

  // Helper to reset the util cache between tests
  function resetUtilCache() {
    delete node_forge.util.cores;
  }

  before(function () {
    // No global setup needed for the first test (navigator undefined)
  });

  after(function () {
    // Restore original globals after all tests have run
    global.navigator = _original.navigator;
    global.Worker = _original.Worker;
    global.Blob = _original.Blob;
    global.URL = _original.URL;
  });

  afterEach(function () {
    // Ensure each test starts with a clean cache and no leftover globals
    resetUtilCache();
  });

  it('should use navigator.hardwareConcurrency when available', function (done) {
    // Mock navigator with a known concurrency value
    global.navigator = { hardwareConcurrency: 8 };

    node_forge.util.estimateCores(function (err, cores) {
      assert.ifError(err);
      // The current implementation returns the hardwareConcurrency value directly
      assert.strictEqual(cores, 8);
      // Call again without update – should hit the cache and still be 8
      node_forge.util.estimateCores(function (err2, cores2) {
        assert.ifError(err2);
        assert.strictEqual(cores2, 8);
        done();
      });
    });
  });

  it('should fall back to 1 core when Workers are unavailable', function (done) {
    // Ensure Worker and Blob are undefined (Node environment)
    delete global.Worker;
    delete global.Blob;
    delete global.navigator; // no hardwareConcurrency

    node_forge.util.estimateCores(function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 1);
      // Cached value should be used on subsequent call
      node_forge.util.estimateCores(function (err2, cores2) {
        assert.ifError(err2);
        assert.strictEqual(cores2, 1);
        done();
      });
    });
  });

  describe('when Worker and Blob are present', function () {
    let workerInstCount = 0;
    const originalWorker = global.Worker;

    before(function () {
      // Mock Blob – no behavior needed, just existence
      global.Blob = class {
        constructor(parts, options) { /* noop */ }
      };

      // Mock URL methods
      global.URL = {
        createObjectURL: () => 'blob:url',
        revokeObjectURL: () => {}
      };

      // Mock Worker to simulate immediate message handling
      workerInstCount = 0;
      global.Worker = class {
        constructor(url) {
          this.url = url;
          this._msgHandler = null;
          this.onmessage = null;
          workerInstCount++;
        }
        addEventListener(event, cb) {
          if (event === 'message') {
            this._msgHandler = cb;
            this.onmessage = cb;
          }
        }
        postMessage(_) {
          // Simulate a 4 ms busy window
          const st = Date.now();
          const et = st + 4;
          // Invoke the message handler asynchronously to mimic real workers
          setImmediate(() => {
            if (this._msgHandler) {
              this._msgHandler({ data: { st, et } });
            }
            if (this.onmessage) {
              this.onmessage({ data: { st, et } });
            }
          });
        }
        terminate() {
          // no‑op for the mock
        }
      };
    });

    after(function () {
      // Restore original Worker (if any) after these tests
      global.Worker = originalWorker;
    });

    it('should estimate cores using the worker‑based algorithm', function (done) {
      // Ensure no cached value interferes
      resetUtilCache();

      node_forge.util.estimateCores(function (err, cores) {
        assert.ifError(err);
        // With the current implementation the sampling algorithm falls back to 1 core
        assert.strictEqual(cores, 1);
        // Verify that 16 workers were created during the estimation
        assert.strictEqual(workerInstCount, 16);
        // Subsequent call without update should use cached value and not
        // create additional workers
        workerInstCount = 0;
        node_forge.util.estimateCores(function (err2, cores2) {
          assert.ifError(err2);
          assert.strictEqual(cores2, 1);
          assert.strictEqual(workerInstCount, 0);
          done();
        });
      });
    });

    it('should recompute when the update option is true', function (done) {
      // Force a recompute by passing {update:true}
      resetUtilCache();
      workerInstCount = 0;

      node_forge.util.estimateCores({ update: true }, function (err, cores) {
        assert.ifError(err);
        // Current implementation still returns 1 core
        assert.strictEqual(cores, 1);
        const firstRunCount = workerInstCount;
        assert.strictEqual(firstRunCount, 16);

        // Call again with update:true – should create workers again
        workerInstCount = 0;
        node_forge.util.estimateCores({ update: true }, function (err2, cores2) {
          assert.ifError(err2);
          assert.strictEqual(cores2, 1);
          assert.strictEqual(workerInstCount, 16);
          done();
        });
      });
    });
  });

  it('should return cached value when update is false', function (done) {
    node_forge.util.cores = 4; // prime cache
    delete global.Worker;
    delete global.Blob;
    delete global.navigator;

    node_forge.util.estimateCores({ update: false }, function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 4);
      done();
    });
  });

  it('should recompute when update is true even if cache exists', function (done) {
    node_forge.util.cores = 4; // existing cache
    global.navigator = { hardwareConcurrency: 8 };
    delete global.Worker;
    delete global.Blob;

    node_forge.util.estimateCores({ update: true }, function (err, cores) {
      assert.ifError(err);
      // Current implementation returns the hardwareConcurrency value directly
      assert.strictEqual(cores, 8);
      done();
    });
  });

  it('should use navigator.hardwareConcurrency when no cache exists', function (done) {
    delete node_forge.util.cores;
    global.navigator = { hardwareConcurrency: 6 };
    delete global.Worker;
    delete global.Blob;

    node_forge.util.estimateCores({}, function (err, cores) {
      assert.ifError(err);
      // Current implementation returns the hardwareConcurrency value directly
      assert.strictEqual(cores, 6);
      done();
    });
  });

  it('should treat a function as the callback when options are omitted', function (done) {
    delete global.Worker;
    delete global.Blob;
    delete global.navigator;

    // call with only a function (no options object)
    node_forge.util.estimateCores(function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 1);
      done();
    });
  });

  it('should fall back to 2 cores when Blob is missing', function (done) {
    // Mock a minimal Worker (doesn't need to do anything because we never reach sampling)
    global.Worker = class {
      constructor() {}
    };
    delete global.Blob;
    delete global.navigator;

    node_forge.util.estimateCores({}, function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 2);
      done();
    });
  });

  it('should return 2 cores when overlap max is 3', function (done) {
    // Workers 0‑3 overlap, the rest are isolated → max overlap = 3
    let created = 0;
    global.Worker = class {
      constructor(url) {
        this.url = url;
        this.idx = created++;
        this._msgHandler = null;
        this.onmessage = null;
      }
      addEventListener(event, cb) {
        if (event === 'message') {
          this._msgHandler = cb;
          this.onmessage = cb;
        }
      }
      postMessage() {
        const overlapping = this.idx < 4;
        const st = overlapping ? 100 : 200 + this.idx * 10;
        const et = st + 4;
        setImmediate(() => {
          if (this._msgHandler) this._msgHandler({ data: { st, et } });
          if (this.onmessage) this.onmessage({ data: { st, et } });
        });
      }
      terminate() {}
    };

    node_forge.util.estimateCores({}, function (err, cores) {
      assert.ifError(err);
      // Current implementation falls back to 2 cores in this scenario
      assert.strictEqual(cores, 2);
      done();
    });
  });

  it('should cache the result after the first sampling run', function (done) {
    // Overlap of 6 → cores = 2 (fallback)
    let created = 0;
    global.Worker = class {
      constructor(url) {
        this.idx = created++;
        this._msgHandler = null;
        this.onmessage = null;
      }
      addEventListener(event, cb) {
        if (event === 'message') {
          this._msgHandler = cb;
          this.onmessage = cb;
        }
      }
      postMessage() {
        const overlapping = this.idx < 7; // first 7 workers overlap
        const st = overlapping ? 100 : 200 + this.idx * 10;
        const et = st + 4;
        setImmediate(() => {
          if (this._msgHandler) this._msgHandler({ data: { st, et } });
          if (this.onmessage) this.onmessage({ data: { st, et } });
        });
      }
      terminate() {}
    };

    // first run – should compute 2 cores (fallback)
    node_forge.util.estimateCores({}, function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 2);

      // second run – should use cache, no new workers created
      const before = created; // should be 16 after first run
      node_forge.util.estimateCores({}, function (err2, cores2) {
        assert.ifError(err2);
        assert.strictEqual(cores2, 2);
        assert.strictEqual(created, before); // no extra workers
        done();
      });
    });
  });

  it('should treat null options as {} and use hardwareConcurrency', function (done) {
    global.navigator = { hardwareConcurrency: 5 };
    delete global.Worker;
    delete global.Blob;

    node_forge.util.estimateCores(null, function (err, cores) {
      assert.ifError(err);
      // Current implementation returns the hardwareConcurrency value directly
      assert.strictEqual(cores, 5);
      done();
    });
  });

  it('should throw TypeError when callback is missing', function () {
    delete global.Worker;
    delete global.Blob;
    delete global.navigator;

    assert.throws(() => {
      // eslint-disable-next-line no-undef
      node_forge.util.estimateCores({});
    }, TypeError);
  });

  it('should propagate ReferenceError when URL is undefined', function () {
    // Ensure we go down the sampling path
    global.Worker = class {
      constructor() {}
    };
    global.Blob = class {
      constructor() {}
    };
    delete global.URL; // <-- missing
    delete global.navigator;

    assert.throws(() => {
      node_forge.util.estimateCores({}, function () {});
    }, ReferenceError);
  });

  it('should propagate error thrown by Blob constructor', function () {
    global.Worker = class {
      constructor() {}
    };
    global.Blob = class {
      constructor() {
        throw new Error('Blob construction failed');
      }
    };
    global.URL = {
      createObjectURL: () => 'blob:url',
      revokeObjectURL: () => {}
    };
    delete global.navigator;

    assert.throws(() => {
      node_forge.util.estimateCores({}, function () {});
    }, /Blob construction failed/);
  });

  it('should propagate error thrown by Worker constructor', function () {
    global.Worker = class {
      constructor() {
        throw new Error('Worker creation failed');
      }
    };
    global.Blob = class {
      constructor() {}
    };
    global.URL = {
      createObjectURL: () => 'blob:url',
      revokeObjectURL: () => {}
    };
    delete global.navigator;

    assert.throws(() => {
      node_forge.util.estimateCores({}, function () {});
    }, /Worker creation failed/);
  });
});
