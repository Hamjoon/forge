let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ecb.prototype.pad', function(done) {
        // Grab the pad function from the ECB mode prototype
        const padFn = node_forge.cipher.modes.ecb.prototype.pad;

        // Helper to convert a string to an array of byte values
        const strToBytes = (str) => Array.from(str).map(ch => ch.charCodeAt(0));
        // Helper to convert an array of byte values back to a string
        const bytesToStr = (bytes) => String.fromCharCode.apply(null, bytes);

        // Test 1: input length not a multiple of blockSize (PKCS#7 padding)
        const input1 = 'ABCDEFGH'; // 8 bytes
        const options1 = { blockSize: 16 }; // block size 16 bytes
        const padded1 = padFn(input1, options1);
        const paddedBytes1 = strToBytes(padded1);
        // Expected: original 8 bytes + 8 bytes of value 0x08
        assert.strictEqual(paddedBytes1.length, 16, 'Padded length should be 16');
        // Verify the padding bytes
        const paddingByte1 = paddedBytes1[8];
        assert.strictEqual(paddingByte1, 0x08, 'Padding byte should be 0x08');
        for (let i = 8; i < 16; i++) {
            assert.strictEqual(paddedBytes1[i], 0x08, `Byte ${i} should be padding 0x08`);
        }

        // Test 2: input length already a multiple of blockSize (full block padding)
        const input2 = '12345678'; // 8 bytes
        const options2 = { blockSize: 8 }; // block size 8 bytes
        const padded2 = padFn(input2, options2);
        const paddedBytes2 = strToBytes(padded2);
        // Expected: original 8 bytes + a full block of 8 bytes of value 0x08
        assert.strictEqual(paddedBytes2.length, 16, 'Padded length should be 16 (full block added)');
        for (let i = 8; i < 16; i++) {
            assert.strictEqual(paddedBytes2[i], 0x08, `Byte ${i} should be padding 0x08`);
        }

        // Test 3: custom blockSize (e.g., 4 bytes)
        const input3 = 'ABCD'; // 4 bytes, already multiple of 4
        const options3 = { blockSize: 4 };
        const padded3 = padFn(input3, options3);
        const paddedBytes3 = strToBytes(padded3);
        // Expected: original 4 bytes + full block of 4 bytes of value 0x04
        assert.strictEqual(paddedBytes3.length, 8, 'Padded length should be 8 (full block added)');
        for (let i = 4; i < 8; i++) {
            assert.strictEqual(paddedBytes3[i], 0x04, `Byte ${i} should be padding 0x04`);
        }

        // All assertions passed
        done();
    });
});