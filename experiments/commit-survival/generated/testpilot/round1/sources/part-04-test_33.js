let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.length', function(done) {
        // Create a new DataBuffer instance
        const db = new node_forge.util.DataBuffer();

        // Initially the length should be 0
        assert.strictEqual(db.length(), 0, 'Initial length should be 0');

        // Write a single byte and then three more bytes via a string
        db.putByte(0x01);          // write pointer +1
        db.putBytes('abc');        // write pointer +3

        // After writing 4 bytes total, length should be 4
        assert.strictEqual(db.length(), 4, 'Length after writes should be 4');

        // Read one byte
        const firstByte = db.getByte();
        assert.strictEqual(firstByte, 0x01, 'First byte should match what was written');

        // Length should now be 3 (4 - 1)
        assert.strictEqual(db.length(), 3, 'Length after reading one byte should be 3');

        // Read two more bytes as a string
        const nextTwo = db.getBytes(2);
        assert.strictEqual(nextTwo, 'ab', 'Next two bytes should be "ab"');

        // Length should now be 1 (3 - 2)
        assert.strictEqual(db.length(), 1, 'Length after reading two more bytes should be 1');

        // Read the final byte
        const lastByte = db.getByte();
        assert.strictEqual(lastByte, 'c'.charCodeAt(0), 'Last byte should be "c"');

        // Length should be back to 0
        assert.strictEqual(db.length(), 0, 'Length after reading all bytes should be 0');

        done();
    });
});