let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.hexToBytes', function(done) {
        const hexToBytes = node_forge.util.hexToBytes;
        // Define test cases with expected byte values (as numbers)
        const cases = [
            { hex: '', expected: [] },
            { hex: '0', expected: [0] },
            { hex: 'f', expected: [15] },
            { hex: '0f', expected: [15] },
            { hex: 'deadbeef', expected: [0xde, 0xad, 0xbe, 0xef] },
            // odd length: first character alone, then pairs
            { hex: 'abc', expected: [0x0a, 0xbc] }
        ];

        cases.forEach(({ hex, expected }) => {
            const result = hexToBytes(hex);
            // Convert the resulting string into an array of char codes (byte values)
            const bytes = Array.from(result).map(ch => ch.charCodeAt(0));
            assert.deepStrictEqual(bytes, expected, `hexToBytes("${hex}")`);
        });

        done();
    });
});