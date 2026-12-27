let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.log.prepareFull', function(done) {
        const msg = 'hello world';
        // prepareFull expects an object (it checks for a "full" property),
        // so we wrap the message in an object with a "full" key.
        const result = node_forge.log.prepareFull({ full: msg });

        // The result should be a string
        assert.strictEqual(typeof result, 'string');

        // It should contain the original message
        assert.ok(result.includes(msg), 'Result does not contain the original message');

        // It should start with an ISO‑8601 timestamp inside brackets, e.g. "[2023-01-01T12:34:56.789Z]"
        const timestampRegex = /^\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\]/;
        assert.ok(timestampRegex.test(result), 'Result does not start with an ISO timestamp');

        done();
    });
});