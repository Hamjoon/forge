let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.asn1.integerToDer', function(done) {
        const testCases = [
            // value, expected DER hex (tag 0x02, length, value)
            { value: 0,      expected: '020100' },          // 0x02 0x01 0x00
            { value: 12345,  expected: '02023039' },        // 0x02 0x02 0x30 0x39
            { value: -1,     expected: '0201ff' },          // 0x02 0x01 0xff
            { value: 128,    expected: '02020080' },        // high‑bit set, needs leading 0x00
            { value: -128,   expected: '020180' }           // negative single‑byte value
        ];

        testCases.forEach(({value, expected}) => {
            const der = node_forge.asn1.integerToDer(value);
            // `der` is a ByteBuffer; `toHex()` returns the hex representation.
            const hex = der.toHex();
            assert.strictEqual(hex, expected, `DER encoding for ${value}`);
        });

        done();
    });
});