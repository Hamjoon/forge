let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer', function(done) {
        // 1. Construct from a UTF-8 string
        const str = 'hello';
        const bufFromString = new node_forge.util.DataBuffer(str, {encoding: 'utf8'});
        // length should match string length in bytes
        assert.strictEqual(bufFromString.length(), Buffer.byteLength(str, 'utf8'));
        // getBytes should return the original string
        assert.strictEqual(bufFromString.getBytes(), str);

        // 2. Construct from a Uint8Array (raw binary data)
        const rawBytes = new Uint8Array([0x00, 0x7F, 0x80, 0xFF]);
        const bufFromUint8 = new node_forge.util.DataBuffer(rawBytes);
        // length should equal the number of bytes
        assert.strictEqual(bufFromUint8.length(), rawBytes.length);
        // getBytes should return a binary string with the same byte values
        const binaryString = bufFromUint8.getBytes();
        // Verify each byte matches
        for (let i = 0; i < rawBytes.length; ++i) {
            assert.strictEqual(binaryString.charCodeAt(i), rawBytes[i]);
        }

        // 3. Test putByte and getByte (read/write at specific offsets)
        const db = new node_forge.util.DataBuffer();
        // put three bytes
        db.putByte(0x41); // 'A'
        db.putByte(0x42); // 'B'
        db.putByte(0x43); // 'C'
        assert.strictEqual(db.length(), 3);
        // read them back using getByte
        assert.strictEqual(db.getByte(0), 0x41);
        assert.strictEqual(db.getByte(1), 0x42);
        assert.strictEqual(db.getByte(2), 0x43);
        // also verify getBytes returns "ABC"
        assert.strictEqual(db.getBytes(), 'ABC');

        // 4. Ensure that providing an unsupported type throws
        assert.throws(() => {
            new node_forge.util.DataBuffer(12345); // number is not allowed
        }, TypeError);

        done();
    });
});