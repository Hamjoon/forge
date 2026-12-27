let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.estimateCores', function(done) {
        const util = node_forge.util;

        // Helper to clean up globals after each scenario
        function cleanup() {
            delete global.navigator;
            delete global.Worker;
            delete global.Blob;
            delete global.URL;
        }

        // Scenario 1: navigator.hardwareConcurrency is available
        cleanup();
        util.cores = undefined;               // reset cached value
        global.navigator = { hardwareConcurrency: 8 };
        // Ensure Worker/Blob are undefined so the function takes the navigator path
        delete global.Worker;
        delete global.Blob;

        util.estimateCores({}, function(err, cores) {
            assert.ifError(err);
            assert.strictEqual(cores, 8, 'Should return hardwareConcurrency value');
            assert.strictEqual(util.cores, 8, 'util.cores should be cached');

            // Scenario 2: Workers not available (Worker undefined)
            cleanup();
            util.cores = undefined;           // reset cached value
            // No navigator, no Worker, no Blob
            delete global.navigator;
            delete global.Worker;
            delete global.Blob;

            util.estimateCores({}, function(err2, cores2) {
                assert.ifError(err2);
                assert.strictEqual(cores2, 1, 'Should default to 1 when Worker is unavailable');
                assert.strictEqual(util.cores, 1, 'util.cores should be cached as 1');

                // Restore environment (in case other tests run)
                cleanup();
                done();
            });
        });
    });
});