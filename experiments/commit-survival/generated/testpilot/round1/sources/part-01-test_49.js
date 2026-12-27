let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.putInt32Le', function(done) {
        // Create a new DataBuffer instance
        const db = new node_forge.util.DataBuffer();

        // Test a known positive integer (0x01020304)
        const testValue = 0x01020304;
        db.putInt32Le(testValue);

        // Retrieve the raw bytes written
        const raw = db.bytes(); // returns a string of bytes
        // Ensure we have exactly 4 bytes
        assert.strictEqual(raw.length, 4, 'DataBuffer should contain 4 bytes after putInt32Le');

        // Convert the string to an array of byte values
        const bytes = [...raw].map(ch => ch.charCodeAt(0));

        // Little‑endian representation of 0x01020304 is [0x04,0x03,0x02,0x01]
        assert.deepStrictEqual(bytes, [0x04, 0x03, 0x02, 0x01],
            `Little‑endian bytes do not match expected for value 0x${testValue.toString(16)}`);

        // Reset the buffer and test a negative value (-1 => 0xFFFFFFFF)
        const db2 = new node_forge.util.DataBuffer();
        db2.putInt32Le(-1);
        const rawNeg = db2.bytes();
        assert.strictEqual(rawNeg.length, 4, 'DataBuffer should contain 4 bytes after putInt32Le with -1');
        const bytesNeg = [...rawNeg].map(ch => ch.charCodeAt(0));
        // All bytes should be 0xFF
        assert.deepStrictEqual(bytesNeg, [0xFF, 0xFF, 0xFF, 0xFF],
            'Little‑endian bytes for -1 should be all 0xFF');

        done();
    });
});