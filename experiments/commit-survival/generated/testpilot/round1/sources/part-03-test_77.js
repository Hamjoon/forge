let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.binary.raw.decode', function(done) {
        // Test 1: No output buffer supplied – should return a Uint8Array
        const str1 = "ABC";
        const result1 = node_forge.util.binary.raw.decode(str1);
        assert.ok(result1 instanceof Uint8Array, 'Result should be a Uint8Array');
        assert.deepStrictEqual(Array.from(result1), [65, 66, 67], 'Uint8Array should contain char codes of "ABC"');

        // Test 2: Output buffer supplied with an offset – should write into the buffer and return byte count
        const outBuffer = new Uint8Array(10);
        // Pre‑fill with a sentinel value to ensure we only modify the intended region
        outBuffer.fill(0xFF);
        const str2 = "Hi";
        const offset = 3;
        const written = node_forge.util.binary.raw.decode(str2, outBuffer, offset);
        assert.strictEqual(written, str2.length, 'Returned byte count should equal input length');
        // Verify that the bytes were written at the correct offset
        assert.strictEqual(outBuffer[offset], 72, 'Character "H" (72) should be at offset');
        assert.strictEqual(outBuffer[offset + 1], 105, 'Character "i" (105) should be at offset+1');
        // Verify that bytes outside the written region remain unchanged (still 0xFF)
        for (let i = 0; i < outBuffer.length; i++) {
            if (i === offset || i === offset + 1) continue;
            assert.strictEqual(outBuffer[i], 0xFF, `Byte at position ${i} should be untouched`);
        }

        done();
    });
});