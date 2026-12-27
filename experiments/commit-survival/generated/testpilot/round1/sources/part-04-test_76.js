let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.bytesToHex', function(done) {
        // Various inputs and their expected hex strings
        const testCases = [
            { bytes: [], expected: '' },
            { bytes: [0, 255, 16, 171], expected: '00ff10ab' },
            { bytes: Buffer.from([0x12, 0x34, 0x56]), expected: '123456' },
            { bytes: new Uint8Array([0xAA, 0xBB, 0xCC]), expected: 'aabbcc' }
        ];

        testCases.forEach(({bytes, expected}) => {
            const result = node_forge.util.bytesToHex(bytes);
            assert.strictEqual(result, expected, `bytesToHex(${JSON.stringify(bytes)}) should be "${expected}"`);
        });

        done();
    });
});