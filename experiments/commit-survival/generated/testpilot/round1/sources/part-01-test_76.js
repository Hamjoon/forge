let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.int32ToBytes', function(done) {
        // helper to build expected string from an array of byte values
        const makeString = (bytes) => bytes.map(b => String.fromCharCode(b)).join('');

        // test cases: [input integer, expected byte array]
        const cases = [
            [0x00000000, [0x00, 0x00, 0x00, 0x00]],
            [0x01020304, [0x01, 0x02, 0x03, 0x04]],
            [0x12345678, [0x12, 0x34, 0x56, 0x78]],
            [0xFFFFFFFF, [0xFF, 0xFF, 0xFF, 0xFF]],
            [-1,          [0xFF, 0xFF, 0xFF, 0xFF]], // -1 is treated as 0xFFFFFFFF in 32‑bit two's complement
            [0x7FFFFFFF, [0x7F, 0xFF, 0xFF, 0xFF]],
            [-2147483648, [0x80, 0x00, 0x00, 0x00]] // 0x80000000
        ];

        cases.forEach(([input, expectedBytes]) => {
            const result = node_forge.util.int32ToBytes(input);
            const expected = makeString(expectedBytes);
            assert.strictEqual(result, expected, `int32ToBytes(${input}) should produce ${expectedBytes.map(b=>b.toString(16).padStart(2,'0')).join(' ')}`);
        });

        done();
    });
});