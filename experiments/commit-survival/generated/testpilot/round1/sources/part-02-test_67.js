let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.getBytes', function(done) {
        // Basic extraction
        let buf = node_forge.util.createBuffer('HelloWorld');
        let first = buf.getBytes(5);               // consume first 5 bytes
        assert.strictEqual(first, 'Hello', 'First 5 bytes should be "Hello"');

        // Remaining bytes without specifying count
        let rest = buf.getBytes();                  // consume the rest
        assert.strictEqual(rest, 'World', 'Remaining bytes should be "World"');

        // Buffer should now be empty
        assert.strictEqual(buf.getBytes(), '', 'Empty buffer should return empty string');

        // Zero count should return empty string and not advance the read pointer
        let bufZero = node_forge.util.createBuffer('ABC');
        let zero = bufZero.getBytes(0);
        assert.strictEqual(zero, '', 'Zero count should return empty string');
        assert.strictEqual(bufZero.getBytes(), 'ABC', 'Buffer should still contain original data after zero count');

        // Count larger than remaining bytes should return all remaining bytes
        let bufLarge = node_forge.util.createBuffer('XYZ');
        let large = bufLarge.getBytes(10);
        assert.strictEqual(large, 'XYZ', 'Requesting more bytes than available should return all remaining bytes');
        assert.strictEqual(bufLarge.getBytes(), '', 'Buffer should be empty after large read');

        done();
    });
});