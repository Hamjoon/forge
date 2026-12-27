let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.ecb.prototype.pad', function(done) {
        // Helper to create a fresh ECB mode object with a given block size
        function createEcbMode(blockSize) {
            // Create an object that inherits from the ECB prototype
            let ecb = Object.create(node_forge.cipher.modes.ecb.prototype);
            ecb.blockSize = blockSize;
            return ecb;
        }

        // Test case 1: input length less than block size
        (function() {
            const blockSize = 16;
            const ecb = createEcbMode(blockSize);
            const input = new node_forge.util.ByteBuffer();
            // 10 bytes of data
            input.putBytes('1234567890');
            // Apply padding
            const ret = ecb.pad(input, {});
            assert.strictEqual(ret, true, 'pad should return true');

            const result = input.bytes(); // raw string, not consumed
            assert.strictEqual(result.length, blockSize, 'padded length should equal block size');

            // Expected padding: 6 bytes of value 0x06
            const paddingValue = blockSize - 10; // 6
            for (let i = 10; i < blockSize; ++i) {
                assert.strictEqual(result.charCodeAt(i), paddingValue,
                    `byte at position ${i} should be padding value ${paddingValue}`);
            }
        })();

        // Test case 2: input length exactly equal to block size
        (function() {
            const blockSize = 16;
            const ecb = createEcbMode(blockSize);
            const input = new node_forge.util.ByteBuffer();
            // 16 bytes of data (full block)
            input.putBytes('ABCDEFGHIJKLMNOP'); // 16 chars
            // Apply padding
            const ret = ecb.pad(input, {});
            assert.strictEqual(ret, true, 'pad should return true');

            const result = input.bytes();
            // After padding we should have two blocks (32 bytes)
            assert.strictEqual(result.length, blockSize * 2,
                'padded length should be two blocks when input is a full block');

            // Expected padding: 16 bytes of value 0x10 (16 decimal)
            const paddingValue = blockSize; // 16
            for (let i = blockSize; i < blockSize * 2; ++i) {
                assert.strictEqual(result.charCodeAt(i), paddingValue,
                    `byte at position ${i} should be padding value ${paddingValue}`);
            }
        })();

        done();
    });
});