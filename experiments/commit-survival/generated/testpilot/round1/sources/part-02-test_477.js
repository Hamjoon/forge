// test-node_forge_random_worker.js
let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

// -------------------------------------------------------------------
// node-forge's random.registerWorker expects a `self` global (as in a
// Web‑Worker environment).  In Node.js `self` is undefined, which
// causes a ReferenceError ("self is not defined") when the library
// tries to access it.  We provide a minimal stub for `self` so that
// the registration code can run without throwing.
// -------------------------------------------------------------------
if (typeof global.self === 'undefined') {
    // a very small stub – just enough for node‑forge to be happy.
    global.self = {
        // the library may try to post a message on the worker itself;
        // we provide a no‑op implementation.
        postMessage: function () {}
    };
}

describe('test node_forge', function () {
    it('test node-forge.random.registerWorker', function (done) {
        // ----------------------------------------------------------------
        // Mock worker that records posted messages and can reply via onmessage
        // ----------------------------------------------------------------
        const posted = [];
        const worker = {
            postMessage: function (msg) {
                posted.push(msg);
                // Simulate a response that the random module would expect.
                // The exact shape is not critical for this test; we just
                // ensure that the onmessage handler is invoked.
                if (typeof this.onmessage === 'function') {
                    this.onmessage({ data: { entropy: [0x01, 0x02, 0x03] } });
                }
            },
            onmessage: null
        };

        // Register the mock worker with node‑forge
        node_forge.random.registerWorker(worker);

        // After registration the worker should have an onmessage handler attached
        assert.strictEqual(
            typeof worker.onmessage,
            'function',
            'worker.onmessage should be a function'
        );

        // Trigger a message to verify the handler works
        worker.postMessage({ type: 'seed' });

        // Ensure that the message was recorded
        assert.ok(posted.length === 1, 'worker.postMessage should have been called once');

        // Clean up the stub so it does not affect other tests
        delete global.self;

        // If we reach this point without errors, the test passes
        done();
    });
});