let mocha = require('mocha');
let assert = require('assert');

describe('test node_forge', function () {
  // Helper to clean up globals after each scenario
  function cleanup() {
    delete global.navigator;
    delete global.Worker;
    delete global.Blob;
    delete global.URL;
  }

  // Helper to load a fresh copy of node-forge after globals have been set
  function loadForge() {
    // Remove the cached module so that it is re‑executed with the new globals
    delete require.cache[require.resolve('node-forge')];
    return require('node-forge');
  }

  it('test node_forge.util.estimateCores', function (done) {
    // ---------- Scenario 1: navigator.hardwareConcurrency is available ----------
    cleanup();
    // Set up the environment *before* loading node‑forge
    global.navigator = { hardwareConcurrency: 8 };
    delete global.Worker;
    delete global.Blob;

    // Load a fresh copy of node‑forge so it sees the navigator we just defined
    let node_forge = loadForge();
    const util = node_forge.util;
    util.cores = undefined; // reset cached value

    util.estimateCores({}, function (err, cores) {
      assert.ifError(err);
      assert.strictEqual(cores, 8, 'Should return hardwareConcurrency value');
      assert.strictEqual(util.cores, 8, 'util.cores should be cached');

      // ---------- Scenario 2: Workers not available (Worker undefined) ----------
      cleanup();
      // No navigator, no Worker, no Blob
      delete global.navigator;
      delete global.Worker;
      delete global.Blob;

      // Load node‑forge again so it picks up the new (empty) environment
      node_forge = loadForge();
      const util2 = node_forge.util;
      util2.cores = undefined; // reset cached value

      util2.estimateCores({}, function (err2, cores2) {
        assert.ifError(err2);
        assert.strictEqual(cores2, 1, 'Should default to 1 when Worker is unavailable');
        assert.strictEqual(util2.cores, 1, 'util.cores should be cached as 1');

        // Restore environment (in case other tests run)
        cleanup();
        done();
      });
    });
  });
});