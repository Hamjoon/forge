let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.at', function(done) {
        const ByteBuffer = node_forge.util.ByteBuffer;

        // Create a ByteBuffer and fill it with known data
        const buf = new ByteBuffer();
        buf.putBytes('ABC'); // data = 'ABC', read = 0

        // Verify that `at` returns the correct char codes at the default read offset (0)
        assert.strictEqual(buf.at(0), 'A'.charCodeAt(0));
        assert.strictEqual(buf.at(1), 'B'.charCodeAt(0));
        assert.strictEqual(buf.at(2), 'C'.charCodeAt(0));

        // Change the internal read offset and verify that `at` respects it
        buf.read = 1;
        assert.strictEqual(buf.at(0), 'B'.charCodeAt(0));
        assert.strictEqual(buf.at(1), 'C'.charCodeAt(0));

        // Out‑of‑bounds access should yield NaN (as charCodeAt does)
        assert.ok(isNaN(buf.at(2)));

        done();
    });
});