let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.binary.base64.encode', function(done) {
        // Helper to get the encode function
        const encode = node_forge.util.binary.base64.encode;

        // 1. Basic encoding without line breaks
        const input1 = Buffer.from('any carnal pleasure.', 'utf8');
        const expected1 = 'YW55IGNhcm5hbCBwbGVhc3VyZS4=';
        const result1 = encode(input1);
        assert.strictEqual(result1, expected1, 'Basic base64 encoding failed');

        // 2. Padding cases
        const cases = [
            { str: 'f',    expected: 'Zg==' },   // 1 byte -> '=='
            { str: 'fo',   expected: 'Zm8=' },   // 2 bytes -> '='
            { str: 'foo',  expected: 'Zm9v' }    // 3 bytes -> no padding
        ];
        cases.forEach(({str, expected}) => {
            const buf = Buffer.from(str, 'utf8');
            const out = encode(buf);
            assert.strictEqual(out, expected, `Padding test failed for "${str}"`);
        });

        // 3. Max line length handling
        const longStr = 'The quick brown fox jumps over the lazy dog. 0123456789';
        const longBuf = Buffer.from(longStr, 'utf8');
        const maxline = 8;
        const encodedWithLines = encode(longBuf, maxline);
        // Split on CRLF
        const lines = encodedWithLines.spl    })
})