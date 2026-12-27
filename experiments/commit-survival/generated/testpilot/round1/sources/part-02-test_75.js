let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.toHex', function(done) {
        // Helper to create a DataBuffer with given byte values and optional read offset
        function makeDataBuffer(bytes, readOffset = 0) {
            // DataBuffer expects a DataView for its .data property
            const buffer = new Uint8Array(bytes);
            const view = new DataView(buffer.buffer);
            const db = new node_forge.util.DataBuffer();
            db.data = view;
            db.read = readOffset;
            return db;
        }

        // Test 1: empty buffer should return empty string
        const emptyDb = makeDataBuffer([]);
        assert.strictEqual(emptyDb.toHex(), '', 'Empty buffer should produce empty hex string');

        // Test 2: known bytes without read offset
        const bytes = [0x00, 0x0F, 0x10, 0xFF];
        const db = makeDataBuffer(bytes);
        // Expected: "00" for 0x00, "0f" for 0x0F (leading zero), "10", "ff"
        const expectedHex = '000f10ff';
        assert.strictEqual(db.toHex(), expectedHex, `Hex conversion mismatch. Expected ${expectedHex}`);

        // Test 3: same buffer with a read offset (skip first two bytes)
        const dbOffset = makeDataBuffer(bytes, 2);
        const expectedHexOffset = '10ff';
        assert.strictEqual(dbOffset.toHex(), expectedHexOffset, `Hex conversion with read offset mismatch. Expected ${expectedHexOffset}`);

        done();
    });
});