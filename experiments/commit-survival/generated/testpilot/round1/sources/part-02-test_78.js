let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.xorBytes', function(done) {
        // Simple XOR of two equal‑length byte strings
        const s1 = '\x0f\x0f\x0f';
        const s2 = '\x01\x02\x03';
        const n = 3;
        const result = node_forge.util.xorBytes(s1, s2, n);
        const expected = '\x0e\x0d\x0c'; // 0x0f^0x01=0x0e, 0x0f^0x02=0x0d, 0x0f^0x03=0x0c
        assert.strictEqual(result, expected);

        // Verify that the length argument truncates the output correctly
        const resultPartial = node_forge.util.xorBytes(s1, s2, 2);
        const expectedPartial = '\x0e\x0d';
        assert.strictEqual(resultPartial, expectedPartial);

        done();
    });
});