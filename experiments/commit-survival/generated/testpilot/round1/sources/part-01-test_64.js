let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.getBytes', function(done) {
        // Create a DataBuffer with known content
        const originalString = 'abcdef';
        const buffer = node_forge.util.createBuffer(originalString);

        // 1. getBytes with explicit count
        const firstTwo = buffer.getBytes(2);
        assert.strictEqual(firstTwo, 'ab', 'First two bytes should be "ab"');

        // 2. getBytes without count should return the rest of the buffer
        const rest = buffer.getBytes();
        assert.strictEqual(rest, 'cdef', 'Remaining bytes should be "cdef"');

        // 3. After reading everything, further getBytes should return empty string
        const empty = buffer.getBytes(1);
        assert.strictEqual(empty, '', 'Reading past the end should return empty string');

        // 4. Verify that requesting more bytes than available returns only the available bytes
        const newBuffer = node_forge.util.createBuffer('12345');
        const tooMany = newBuffer.getBytes(10); // request more than length
        assert.strictEqual(tooMany, '12345', 'Requesting more bytes than present returns all remaining bytes');

        // 5. Ensure that after the over‑read, the buffer is exhausted
        const afterExhaust = newBuffer.getBytes();
        assert.strictEqual(afterExhaust, '', 'Buffer should be exhausted after over‑read');

        done();
    });
});