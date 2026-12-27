let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pem.encode', function(done) {
        // Simple PEM message
        const msg = {
            type: 'TEST',
            body: 'Hello World'
        };

        // node-forge uses CRLF (\\r\\n) as line endings, so we build the expected
        // string with the same line endings.
        const eol = '\r\n';
        const expectedPem =
            '-----BEGIN TEST-----' + eol +
            'SGVsbG8gV29ybGQ=' + eol +
            '-----END TEST-----' + eol;

        const pem = node_forge.pem.encode(msg);
        assert.strictEqual(pem, expectedPem);

        // Override the type via options
        const pemOverride = node_forge.pem.encode(msg, {type: 'OVERRIDE'});
        const expectedOverride =
            '-----BEGIN OVERRIDE-----' + eol +
            'SGVsbG8gV29ybGQ=' + eol +
            '-----END OVERRIDE-----' + eol;
        assert.strictEqual(pemOverride, expectedOverride);

        done();
    });
});