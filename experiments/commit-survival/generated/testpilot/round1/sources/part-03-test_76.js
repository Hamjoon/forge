let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.binary.raw.decode', function(done) {
        const decode = node_forge.util.binary.raw.decode;

        // Simple decode without offset
        const str = String.fromCharCode(0, 1, 255); // binary string: 0x00 0x01 0xFF
        const out = new Uint8Array(3);
        const written = decode(str, out, 0);
        assert.strictEqual(written, 3, 'should report 3 bytes written');
        assert.deepStrictEqual(Array.from(out), [0, 1, 255], 'output buffer should contain the decoded bytes');

        // Decode with a non‑zero offset
        const out2 = new Uint8Array(5);
        out2[0] = 9; // pre‑fill with sentinel values
        out2[1] = 9;
        const written2 = decode(str, out2, 2);
        assert.strictEqual(written2, 3, 'should report 3 bytes written with offset');
        assert.deepStrictEqual(Array.from(out2), [9, 9, 0, 1, 255], 'bytes should be written starting at the given offset');

        done();
    });
});