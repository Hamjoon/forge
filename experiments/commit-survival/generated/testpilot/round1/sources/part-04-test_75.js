let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.bytesToHex', function(done) {
        // Test vectors: input byte strings and their expected hex representations
        const testCases = [
            { bytes: '', expected: '' },
            { bytes: String.fromCharCode(0x00), expected: '00' },
            { bytes: String.fromCharCode(0x12, 0x34, 0xAB, 0xCD), expected: '1234abcd' },
            { bytes: String.fromCharCode(0xFF, 0x00, 0xFF), expected: 'ff00ff' },
            { bytes: String.fromCharCode(0x01, 0x23, 0x45, 0x67, 0x89, 0xAB, 0xCD, 0xEF), expected: '0123456789abcdef' }
        ];

        testCases.forEach(({bytes, expected}) => {
            const result = node_forge.util.bytesToHex(bytes);
            assert.strictEqual(result, expected, `bytesToHex failed for input ${JSON.stringify(bytes)}`);
        });

        done();
    });
});