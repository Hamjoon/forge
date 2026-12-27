let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.asn1.derToInteger', function(done) {
        // Helper to create a forge buffer from a hex string
        function hexToBuffer(hex) {
            // Convert hex string to binary string
            let bin = '';
            for (let i = 0; i < hex.length; i += 2) {
                bin += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
            }
            return node_forge.util.createBuffer(bin);
        }

        // 1. Normal conversion using a forge buffer (positive integer)
        const bufPos = hexToBuffer('3039'); // 0x3039 = 12345
        const resultPos = node_forge.asn1.derToInteger(bufPos);
        assert.strictEqual(resultPos, 12345, 'Positive integer conversion failed');

        // 2. Conversion when a raw string is supplied (negative integer)
        // 0xFFFF as a signed 16‑bit integer should be -1
        const rawNeg = '\xFF\xFF';
        const resultNeg = node_forge.asn1.derToInteger(rawNeg);
        assert.strictEqual(resultNeg, -1, 'Negative integer conversion from string failed');

        // 3. Ensure an error is thrown for integers larger than 32 bits
        const bufTooLarge = hexToBuffer('0102030405'); // 5 bytes = 40 bits
        assert.throws(
            () => node_forge.asn1.derToInteger(bufTooLarge),
            /Integer too large/,
            'Did not throw for integer > 32 bits'
        );

        done();
    });
});