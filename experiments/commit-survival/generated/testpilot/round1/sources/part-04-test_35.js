let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.length', function(done) {
        // 1. Empty buffer should have length 0
        let emptyBuf = node_forge.util.createBuffer();
        assert.strictEqual(emptyBuf.length(), 0, 'Empty buffer length should be 0');

        // 2. Buffer created from a UTF-8 string should have length equal to byte length
        const str = 'Hello, 世界'; // contains multibyte characters
        let strBuf = node_forge.util.createBuffer(str, 'utf8');
        // Buffer's internal write pointer should equal the UTF-8 byte length of the string
        const expectedStrLen = Buffer.byteLength(str, 'utf8');
        assert.strictEqual(strBuf.length(), expectedStrLen, 'String buffer length mismatch');

        // 3. After putting raw bytes, length should increase by the number of bytes added
        const beforePut = strBuf.length();
        const extraBytes = 'ABC';
        strBuf.putBytes(extraBytes);
        assert.strictEqual(strBuf.length(), beforePut + extraBytes.length,
            'Length after putBytes should increase by byte count');

        // 4. After putting a 32‑bit integer, length should increase by 4 bytes
        const beforeInt = strBuf.length();
        strBuf.putInt32(0x01020304);
        assert.strictEqual(strBuf.length(), beforeInt + 4,
            'Length after putInt32 should increase by 4');

        // 5. After reading (getting) bytes, length should decrease accordingly
        const beforeGet = strBuf.length();
        const getCount = 5;
        strBuf.getBytes(getCount);
        assert.strictEqual(strBuf.length(), beforeGet - getCount,
            'Length after getBytes should decrease by the number of bytes read');

        done();
    });
});