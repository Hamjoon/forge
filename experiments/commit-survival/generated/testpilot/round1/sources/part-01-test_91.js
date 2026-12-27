let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.text.utf16.encode', function(done) {
        // Simple UTF‑16BE encoding test
        const str = 'AB'; // U+0041 U+0042
        const out = node_forge.util.createBuffer(); // empty buffer

        // Encode the string into the buffer
        const result = node_forge.util.text.utf16.encode(str, out);

        // The function should return the same buffer that was passed in
        assert.strictEqual(result, out, 'encode should return the output buffer');

        // Retrieve the raw bytes from the buffer
        const encodedBytes = out.getBytes();

        // Expected UTF‑16BE byte sequence: 0x00 0x41 0x00 0x42
        const expected = '\x00A\x00B';

        assert.strictEqual(encodedBytes, expected, 'UTF‑16BE encoding is incorrect');

        // Verify that calling encode without an output buffer still works
        const implicitOut = node_forge.util.text.utf16.encode(str);
        assert.strictEqual(implicitOut.getBytes(), expected, 'Implicit buffer encoding failed');

        done();
    });
});