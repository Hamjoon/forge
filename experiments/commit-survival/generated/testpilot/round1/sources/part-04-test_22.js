let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.getBytes', function(done) {
        // Create a ByteBuffer with known content
        const buf = node_forge.util.createBuffer('HelloWorld', 'utf8');

        // getBytes with a specific count should return that many characters
        const firstPart = buf.getBytes(5);
        assert.strictEqual(firstPart, 'Hello');

        // The buffer should now have only the remaining bytes
        assert.strictEqual(buf.length(), 5);

        // Calling getBytes without a count returns all remaining bytes
        const secondPart = buf.getBytes();
        assert.strictEqual(secondPart, 'World');
        assert.strictEqual(buf.length(), 0);

        // Attempting to read more bytes than are available should throw
        const emptyBuf = node_forge.util.createBuffer('');
        assert.throws(() => {
            emptyBuf.getBytes(1);
        }, /out of bounds|exceeds|invalid/i);

        done();
    });
});