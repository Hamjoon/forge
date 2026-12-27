let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.binary.base64.decode', function(done) {
        // Base64 for "Hello World!"
        const b64 = 'SGVsbG8gV29ybGQh';
        const expected = 'Hello World!';

        // 1. Decode without providing an output buffer
        const result = node_forge.util.binary.base64.decode(b64);
        // node-forge newer versions return a Uint8Array; older versions return a string.
        const decodedStr = typeof result === 'string'
            ? result
            : Buffer.from(result).toString('utf8');
        assert.strictEqual(decodedStr, expected, 'Decoded string should match expected output');

        // 2. Decode into a ByteStringBuffer with offset 0
        const buffer = new node_forge.util.ByteStringBuffer();
        node_forge.util.binary.base64.decode(b64, buffer, 0);
        assert.strictEqual(buffer.getBytes(), expected, 'Buffer content should match expected output');

        // 3. Decode into a ByteStringBuffer with a prefix and non‑zero offset
        const prefix = 'PREFIX';
        const bufferWithPrefix = new node_forge.util.ByteStringBuffer(prefix);
        // offset is the length of the prefix (6 bytes)
        node_forge.util.binary.base64.decode(b64, bufferWithPrefix, prefix.length);
        assert.strictEqual(
            bufferWithPrefix.getBytes(),
            prefix + expected,
            'Buffer should contain the prefix followed by the decoded data'
        );

        done();
    });
});