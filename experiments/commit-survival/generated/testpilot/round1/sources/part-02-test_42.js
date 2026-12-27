let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.accommodate', function(done) {
        // Helper to create a DataBuffer from a string
        // NOTE: `forge.util.createBuffer` returns a ByteStringBuffer which does not expose
        // the `accommodate` method.  We need a `DataBuffer` instance instead.
        const createBuf = (str) => new node_forge.util.DataBuffer(str);

        // 1. When the buffer already has enough space, accommodate should be a no‑op
        const buf1 = createBuf('hello');
        const len1Before = buf1.length();
        const ret1 = buf1.accommodate(3); // amount less than current length
        assert.strictEqual(ret1, buf1, 'accommodate should return the same instance');
        assert.strictEqual(buf1.length(), len1Before,
            'length should remain unchanged when already sufficient');

        // 2. When the buffer is too small, it should grow correctly and preserve existing data
        const buf2 = createBuf('abc');
        const originalBytes = buf2.bytes(); // should be 'abc'
        const ret2 = buf2.accommodate(10, 5); // amount > current length, growSize provided but amount dominates
        assert.strictEqual(ret2, buf2, 'accommodate should return the same instance after growth');
        // Expected new length = original length (3) + max(growSize, amount) = 3 + 10 = 13
        assert.strictEqual(buf2.length(), 13,
            'buffer should have grown to the correct new length');
        // Verify that the original bytes are still present at the start of the buffer
        const afterBytes = buf2.bytes();
        assert.strictEqual(afterBytes.slice(0, originalBytes.length), originalBytes,
            'original data should be preserved after growth');

        done();
    });
});