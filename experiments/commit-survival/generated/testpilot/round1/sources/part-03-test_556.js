let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.log.prepareStandardFull', function(done) {
        // Create a deterministic message object
        const testMessage = {
            level: 'info',
            message: 'unit test message',
            // Use a fixed timestamp so the output is predictable
            timestamp: new Date('2020-01-01T12:34:56Z')
        };

        // Call the function under test
        const formatted = node_forge.log.prepareStandardFull(testMessage);

        // Verify that the result is a string and contains the expected parts
        assert.strictEqual(typeof formatted, 'string');
        // The level should appear in the output
        assert.ok(formatted.includes('info'), 'output should contain the log level');
        // The original message should appear in the output
        assert.ok(formatted.includes('unit test message'), 'output should contain the log message');
        // The timestamp should be formatted (ISO string or similar) and present
        // We check for the date part to avoid locale‑specific formatting issues
        assert.ok(formatted.includes('2020-01-01'), 'output should contain the date part of the timestamp');

        done();
    });
});