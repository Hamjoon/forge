let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.registerWorker', function(done) {
        // Create a minimal mock worker that only implements postMessage.
        // The registerWorker function should attach an onmessage handler to it.
        const mockWorker = {
            // Capture any messages sent to the worker (not used in this test)
            postMessage: function(msg) {
                // No‑op – we only need the method to exist.
            }
        };

        // Register the mock worker with forge's random module.
        // This should not throw and should set an onmessage handler.
        try {
            node_forge.random.registerWorker(mockWorker);
        } catch (e) {
            return done(e);
        }

        // Verify that the worker now has an onmessage function attached.
        assert.strictEqual(
            typeof mockWorker.onmessage,
            'function',
            'registerWorker should assign an onmessage handler to the worker'
        );

        // Optionally, we can trigger the onmessage handler with a dummy response
        // to ensure it does not crash. Forge expects a message with an `op`
        // property; we provide a minimal valid shape.
        const dummyResponse = { op: 'seed', seed: '' };
        try {
            mockWorker.onmessage({ data: dummyResponse });
        } catch (e) {
            return done(e);
        }

        // If we reach this point, the registration behaved as expected.
        done();
    });
});