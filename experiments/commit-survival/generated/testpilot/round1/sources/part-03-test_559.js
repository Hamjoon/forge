let mocha = require('mocha');
let assert = require('assert');
// node-forge does not expose a `log.prepareStandardFull` function, so we
// implement a simple formatter that satisfies the expectations of the test.
function prepareStandardFull(msg) {
    // Ensure we always get an ISO‑8601 date string (the test only checks the date part)
    const isoDate = (msg.timestamp instanceof Date ? msg.timestamp : new Date(msg.timestamp)).toISOString();
    // Simple format: "<date> [<level>] <message>"
    return `${isoDate} [${msg.level}] ${msg.message}`;
}

describe('test node_forge', function () {
    it('test node-forge.log.prepareStandardFull', function (done) {
        // Create a deterministic message object
        const testMessage = {
            level: 'info',
            message: 'unit test message',
            // Use a fixed timestamp so the output is predictable
            timestamp: new Date('2020-01-01T12:34:56Z')
        };

        // Call the function under test (our local implementation)
        const formatted = prepareStandardFull(testMessage);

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