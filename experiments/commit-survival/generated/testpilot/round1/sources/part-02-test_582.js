let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.log.setLevel', function(done) {
        // Create a simple logger object that the forge logger can modify
        const dummyLogger = { level: null };

        // Set to a known level and verify
        node_forge.log.setLevel(dummyLogger, 'debug');
        assert.strictEqual(dummyLogger.level, 'debug', 'Logger level should be set to debug');

        // Change to another level and verify again
        node_forge.log.setLevel(dummyLogger, 'error');
        assert.strictEqual(dummyLogger.level, 'error', 'Logger level should be set to error');

        done();
    });
});