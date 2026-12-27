let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pem.encode', function(done) {
        // Minimal PEM message: only type and body, no extra headers.
        const msg = {
            type: 'TEST',
            body: 'Hello World' // raw binary string
        };

        const pem = node_forge.pem.encode(msg);

        // Expected PEM output (CRLF line endings)
        const expected = 
            '-----BEGIN TEST-----\r\n' +
            'SGVsbG8gV29ybGQ=\r\n' +
            '-----END TEST-----\r\n';

        assert.strictEqual(pem, expected);
        done();
    });
});