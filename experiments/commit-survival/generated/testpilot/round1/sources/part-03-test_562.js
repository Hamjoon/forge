let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.log.lock', function(done) {
        // Create a simple dummy logger with the typical methods.
        const dummyLogger = {
            info: () => {},
            warn: () => {},
            error: () => {}
        };

        // The lock function should not throw when called.
        assert.doesNotThrow(() => {
            node_forge.log.lock(dummyLogger, true);
        }, 'node_forge.log.lock threw an unexpected error');

        // It should also return undefined (no meaningful return value).
        const result = node_forge.log.lock(dummyLogger, false);
        assert.strictEqual(result, undefined, 'node_forge.log.lock should return undefined');

        done();
    });
});