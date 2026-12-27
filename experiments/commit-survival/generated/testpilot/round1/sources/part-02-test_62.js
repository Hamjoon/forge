let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.getInt32Le', function(done) {
        // Positive number test: 0x12345678 (little-endian bytes 78 56 34 12)
        let dbPos = new node_forge.util.DataBuffer();
        dbPos.putByte(0x78);
        dbPos.putByte(0x56);
        dbPos.putByte(0x34);
        dbPos.putByte(0x12);
        dbPos.read = 0; // reset read offset
        let valPos = dbPos.getInt32Le();
        assert.strictEqual(valPos, 0x12345678);

        // Negative number test: -1 (bytes FF FF FF FF)
        let dbNegOne = new node_forge.util.DataBuffer();
        dbNegOne.putByte(0xFF);
        dbNegOne.putByte(0xFF);
        dbNegOne.putByte(0xFF);
        dbNegOne.putByte(0xFF);
        dbNegOne.read = 0;
        let valNegOne = dbNegOne.getInt32Le();
        assert.strictEqual(valNegOne, -1);

        // Minimum 32‑bit signed int: -2147483648 (bytes 00 00 00 80)
        let dbMinInt = new node_forge.util.DataBuffer();
        dbMinInt.putByte(0x00);
        dbMinInt.putByte(0x00);
        dbMinInt.putByte(0x00);
        dbMinInt.putByte(0x80);
        dbMinInt.read = 0;
        let valMinInt = dbMinInt.getInt32Le();
        assert.strictEqual(valMinInt, -2147483648);

        done();
    });
});