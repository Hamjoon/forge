let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.isArrayBuffer', function(done) {
        const isArrayBuffer = node_forge.util.isArrayBuffer;

        // Positive test: should return true for a real ArrayBuffer
        const ab = new ArrayBuffer(16);
        assert.strictEqual(isArrayBuffer(ab), true, 'ArrayBuffer instance should be recognized');

        // Negative tests: various non‑ArrayBuffer values
        assert.strictEqual(isArrayBuffer(null), false, 'null should not be recognized');
        assert.strictEqual(isArrayBuffer(undefined), false, 'undefined should not be recognized');
        assert.strictEqual(isArrayBuffer({}), false, 'plain object should not be recognized');
        assert.strictEqual(isArrayBuffer('test'), false, 'string should not be recognized');
        assert.strictEqual(isArrayBuffer(Buffer.alloc(8)), false, 'Node Buffer should not be recognized');
        assert.strictEqual(isArrayBuffer(new Uint8Array(8)), false, 'Typed array should not be recognized');

        // Edge case: when ArrayBuffer is undefined in the environment
        const originalAB = global.ArrayBuffer;
        try {
            delete global.ArrayBuffer; // simulate environment without ArrayBuffer
            assert.strictEqual(isArrayBuffer(ab), false, 'Should return false when ArrayBuffer is undefined');
        } finally {
            // Restore the original ArrayBuffer constructor
            global.ArrayBuffer = originalAB;
        }

        done();
    });
});