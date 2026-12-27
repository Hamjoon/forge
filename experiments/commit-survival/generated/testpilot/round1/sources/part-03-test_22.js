let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.setAt', function(done) {
        const ByteBuffer = node_forge.util.ByteBuffer;

        // Test replacement in the middle of the buffer
        const buf = new ByteBuffer();
        buf.putBytes('abcde');
        const ret = buf.setAt(2, 'Z'.charCodeAt(0));
        assert.strictEqual(ret, buf, 'setAt should return the buffer itself');
        const result = buf.getBytes(5);
        assert.strictEqual(result, 'abZde', 'setAt should replace character at index 2');

        // Test replacement at the start of the buffer
        const bufStart = new ByteBuffer();
        bufStart.putBytes('hello');
        bufStart.setAt(0, 'Y'.charCodeAt(0));
        const resultStart = bufStart.getBytes(5);
        assert.strictEqual(resultStart, 'Yello', 'setAt should replace the first character');

        // Test replacement at the end of the buffer
        const bufEnd = new ByteBuffer();
        bufEnd.putBytes('world');
        bufEnd.setAt(4, '!'.charCodeAt(0));
        const resultEnd = bufEnd.getBytes(5);
        // The last character (index 4) should be replaced with '!'
        assert.strictEqual(resultEnd, 'worl!', 'setAt should replace the last character');

        done();
    });
});