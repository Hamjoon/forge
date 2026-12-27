let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.log.makeLogger', function(done) {
        // Capture calls made to the supplied log function
        const calls = [];
        function logFunction(level, message) {
            calls.push({ level, message });
        }

        // Create a logger using the captured log function
        const logger = node_forge.log.makeLogger(logFunction);

        // Exercise the logger's methods
        logger.debug('debug message');
        logger.info('info message');
        logger.warning('warning message');
        logger.error('error message');

        // Verify that the log function was called with the correct level/message pairs
        assert.strictEqual(calls.length, 4, 'expected four log calls');

        assert.strictEqual(calls[0].level, 'debug');
        assert.strictEqual(calls[0].message, 'debug message');

        assert.strictEqual(calls[1].level, 'info');
        assert.strictEqual(calls[1].message, 'info message');

        assert.strictEqual(calls[2].level, 'warning');
        assert.strictEqual(calls[2].message, 'warning message');

        assert.strictEqual(calls[3].level, 'error');
        assert.strictEqual(calls[3].message, 'error message');

        done();
    });
});