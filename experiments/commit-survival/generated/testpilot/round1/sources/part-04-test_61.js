let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.setAt', function(done) {
        // Create a DataBuffer with known content
        const originalString = 'hello';
        const db = new node_forge.util.DataBuffer(originalString);

        // Verify initial bytes
        for (let i = 0; i < originalString.length; i++) {
            assert.strictEqual(db.getByte(i), originalString.charCodeAt(i));
        }

        // Change the middle byte ('e' -> 0x41 which is 'A')
        const indexToChange = 1; // 'e' is at position 1
        const newByte = 0x41; // ASCII 'A'
        db.setAt(indexToChange, newByte);

        // Verify the byte was changed
        assert.strictEqual(db.getByte(indexToChange), newByte);

        // Verify other bytes remain unchanged
        assert.strictEqual(db.getByte(0), originalString.charCodeAt(0)); // 'h'
        assert.strictEqual(db.getByte(2), originalString.charCodeAt(2)); // 'l'
        assert.strictEqual(db.getByte(3), originalString.charCodeAt(3)); // 'l'
        assert.strictEqual(db.getByte(4), originalString.charCodeAt(4)); // 'o'

        // Ensure that setting a byte out of bounds throws an error
        assert.throws(() => {
            db.setAt(10, 0x00); // index 10 is beyond the buffer length (5)
        }, /RangeError|out of bounds|index/);

        done();
    });
});