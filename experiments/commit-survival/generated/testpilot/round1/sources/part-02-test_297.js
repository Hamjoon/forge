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
        // Expected PEM output (base64 of "Hello World")
        const expectedPem = '-----BEGIN TEST-----\nSGVsbG8gV29ybGQ=\n-----END TEST-----\n';
        const pem = node_forge.pem.encode(msg);
        assert.strictEqual(pem, expectedPem);

        // Override the type via options
        const pemOverride = node_forge.pem.encode(msg, {type: 'OVERRIDE'});
        const expectedOverride = '-----BEGIN OVERRIDE-----\nSGVsbG8gV29ybGQ=\n-----END OVERRIDE-----\n';
        assert.strictEqual(pemOverride, expectedOverride);

        done();
    });
});