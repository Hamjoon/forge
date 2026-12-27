let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.decode64', function(done) {
        const decode = node_forge.util.decode64;

        const testCases = [
            // plain base64, no padding
            { input: 'SGVsbG8gV29ybGQh', expected: 'Hello World!' },
            // base64 with whitespace and line breaks (non‑base64 chars should be ignored)
            { input: ' SGVsbG8gV29y bGQh\n', expected: 'Hello World!' },
            // base64 with padding
            { input: 'U29tZSBkYXRhLg==', expected: 'Some data.' },
            // base64 with extra non‑base64 characters after padding
            { input: 'U29tZSBkYXRhLg==!!!', expected: 'Some data.' }
        ];

        testCases.forEach(({input, expected}) => {
            const result = decode(input);
            assert.strictEqual(result, expected, `Failed decoding "${input}"`);
        });

        done();
    });
});