let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.createBuffer', function(done) {
        // Create a buffer from a UTF-8 string
        const str = 'Hello, 🌍!';
        const buf = node_forge.util.createBuffer(str, 'utf8');

        // The buffer length should equal the byte length of the UTF-8 string
        const expectedLength = Buffer.byteLength(str, 'utf8');
        assert.strictEqual(buf.length(), expectedLength, 'Buffer length mismatch');

        // The buffer content retrieved as UTF-8 should equal the original string
        const retrieved = buf.getBytes();
        const decoded = node_forge.util.decodeUtf8(retrieved);
        assert.strictEqual(decoded, str, 'Decoded string does not match original');

        // Create a buffer from a raw binary string (each char is a byte)
        const raw = '\x00\xFF\x7F';
        const rawBuf = node_forge.util.createBuffer(raw, 'raw');
        assert.strictEqual(rawBuf.length(), raw.length, 'Raw buffer length mismatch');
        assert.strictEqual(rawBuf.getBytes(), raw, 'Raw buffer content mismatch');

        // Create a buffer from a Uint8Array
        const uint8 = new Uint8Array([1, 2, 3, 255]);
        const uintBuf = node_forge.util.createBuffer(uint8);
        assert.strictEqual(uintBuf.length(), uint8.length, 'Uint8Array buffer length mismatch');
        // Convert back to Uint8Array to compare
        const back = new Uint8Array(uintBuf.bytes().spl)    })
})