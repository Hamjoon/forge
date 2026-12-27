let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer', function(done) {
        // 1. String input
        const str = 'Hello, Forge!';
        const bufFromString = new node_forge.util.ByteBuffer(str);
        assert.strictEqual(bufFromString.data, str, 'String data should be stored unchanged');
        assert.strictEqual(bufFromString.read, 0, 'Read pointer should start at 0');

        // 2. Node Buffer input
        const nodeBuf = Buffer.from([0x41, 0x42, 0x43]); // "ABC"
        const bufFromNodeBuf = new node_forge.util.ByteBuffer(nodeBuf);
        assert.strictEqual(bufFromNodeBuf.data, 'ABC', 'Node Buffer should be converted to binary string');
        assert.strictEqual(bufFromNodeBuf.read, 0);

        // 3. Uint8Array (ArrayBuffer view) input
        const uint8 = new Uint8Array([0x61, 0x62, 0x63]); // "abc"
        const bufFromUint8 = new node_forge.util.ByteBuffer(uint8);
        assert.strictEqual(bufFromUint8.data, 'abc', 'Uint8Array should be converted to binary string');
        assert.strictEqual(bufFromUint8.read, 0);

        // 4. ArrayBuffer input
        const arrBuf = uint8.buffer; // same underlying buffer as above
        const bufFromArrayBuffer = new node_forge.util.ByteBuffer(arrBuf);
        // The ArrayBuffer may contain extra zeroes beyond the view length; forge only reads the view length
        // To be safe, we compare only the first three characters.
        assert.strictEqual(bufFromArrayBuffer.data.slice(0,3), 'abc', 'ArrayBuffer should be converted to binary string');
        assert.strictEqual(bufFromArrayBuffer.read, 0);

        // 5. Copy constructor (existing ByteBuffer)
        const copyBuf = new node_forge.util.ByteBuffer(bufFromString);
        assert.strictEqual(copyBuf.data, bufFromString.data, 'Copy should preserve data');
        assert.strictEqual(copyBuf.read, bufFromString.read, 'Copy should preserve read pointer');

        done();
    });
});