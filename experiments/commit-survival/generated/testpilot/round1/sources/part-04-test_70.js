let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.createBuffer', function(done) {
        // 1. Default (raw) encoding – should store the exact string bytes
        const rawBuf = node_forge.util.createBuffer('hello');
        assert.strictEqual(rawBuf.toString(), 'hello', 'Raw buffer should contain the original string');

        // 2. UTF‑8 encoding – node‑forge does not automatically encode the string
        //    when the second argument is 'utf8', so we encode it ourselves first.
        const utf8String = '✓'; // U+2713 CHECK MARK (3 bytes in UTF‑8)
        const utf8Encoded = node_forge.util.encodeUtf8(utf8String);
        const utf8Buf = node_forge.util.createBuffer(utf8Encoded);
        // Build the expected binary representation using Node's Buffer
        const expectedBinary = Buffer.from(utf8String, 'utf8').toString('binary');
        assert.strictEqual(utf8Buf.toString(), expectedBinary,
            'UTF‑8 buffer should contain the UTF‑8 encoded bytes');

        // 3. No input – should create an empty ByteBuffer
        const emptyBuf = node_forge.util.createBuffer();
        // ByteBuffer exposes a length() method
        assert.strictEqual(emptyBuf.length(), 0, 'Empty buffer should have length 0');

        done();
    });
});