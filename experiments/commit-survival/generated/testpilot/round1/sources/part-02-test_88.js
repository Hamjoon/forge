let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.binary.base64.decode', function(done) {
        // Simple base64 decode
        let result = node_forge.util.binary.base64.decode('SGVsbG8=');
        assert.deepStrictEqual(Array.from(result), [72, 101, 108, 108, 111]);

        // Decode should ignore non‑base64 characters (spaces, newline)
        let result2 = node_forge.util.binary.base64.decode('S G V s b G 8 =\n');
        assert.deepStrictEqual(Array.from(result2), [72, 101, 108, 108, 111]);

        // Decode with a pre‑allocated output buffer and an offset
        let out = new Uint8Array(10);
        out.fill(0xFF); // fill with a sentinel value
        let written = node_forge.util.binary.base64.decode('SGVsbG8=', out, 2);
        assert.strictEqual(written, 5); // 5 bytes written
        assert.deepStrictEqual(Array.from(out.slice(2, 2 + 5)), [72, 101, 108, 108, 111]);
        // Ensure surrounding bytes are untouched
        assert.strictEqual(out[0], 0xFF);
        assert.strictEqual(out[1], 0xFF);
        assert.strictEqual(out[7], 0xFF);
        assert.strictEqual(out[8], 0xFF);
        assert.strictEqual(out[9], 0xFF);

        done();
    });
});