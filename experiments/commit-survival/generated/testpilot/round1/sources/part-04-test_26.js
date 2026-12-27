let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.getBytes', function(done) {
        // Create a ByteBuffer with a known string
        const original = 'HelloWorld';
        const buffer = node_forge.util.createBuffer(original);

        // Retrieve the first 5 bytes
        const part1 = buffer.getBytes(5);
        assert.strictEqual(part1, 'Hello', 'First 5 bytes should be "Hello"');

        // Retrieve the next 5 bytes
        const part2 = buffer.getBytes(5);
        assert.strictEqual(part2, 'World', 'Next 5 bytes should be "World"');

        // Buffer should now be exhausted; getBytes without count returns empty string
        const empty = buffer.getBytes();
        assert.strictEqual(empty, '', 'No bytes should remain after full consumption');

        // Test requesting more bytes than are available
        const buffer2 = node_forge.util.createBuffer('ABC');
        const all = buffer2.getBytes(10);
        assert.strictEqual(all, 'ABC', 'Requesting more bytes than available should return all remaining bytes');

        // After consuming all, subsequent calls should return empty string
        const after = buffer2.getBytes();
        assert.strictEqual(after, '', 'Buffer should be empty after consuming all bytes');

        done();
    });
});