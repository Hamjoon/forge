let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.log.prepareStandard', function(done) {
        const testMessage = 'TestMessage123';
        // `prepareStandard` expects a log‑object (e.g. { message: '…' }) rather than a raw string.
        const logObj = { message: testMessage };
        const result = node_forge.log.prepareStandard(logObj);

        if (typeof result === 'function') {
            const formatted = result('info');
            assert.strictEqual(typeof formatted, 'string');
            assert.ok(
                formatted.includes(testMessage),
                'Formatted output should contain the original message'
            );
        } else {
            assert.strictEqual(typeof result, 'string');
            assert.ok(
                result.includes(testMessage),
                'Result should contain the original message'
            );
        }
        done();
    });
});