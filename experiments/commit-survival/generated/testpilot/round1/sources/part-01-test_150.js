let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.cfb.prototype.start', function(done) {
        // 1. Verify that missing IV throws an error
        let modeNoIv = new node_forge.cipher.modes.cfb();
        assert.throws(() => {
            modeNoIv.start({});
        }, /Invalid IV parameter/);

        // 2. Verify proper initialization when IV is provided
        // Create a 16‑byte IV (block size for CFB is 16 bytes)
        const ivString = '1234567890abcdef'; // 16 characters
        const ivBuffer = node_forge.util.createBuffer(ivString);

        let mode = new node_forge.cipher.modes.cfb();
        // start should not throw
        mode.start({ iv: ivBuffer });

        // node‑forge may store the IV internally as a Uint8Array (or similar).
        // Convert it back to a binary string for comparison.
        const internalIvBytes = (function(iv) {
            // If it's already a string, just return it.
            if (typeof iv === 'string') return iv;
            // If it's an array of numbers (e.g., Uint8Array), turn it into a string.
            if (Array.isArray(iv) || (iv && typeof iv.length === 'number')) {
                return String.fromCharCode.apply(null, iv);
            }
            // If it's a forge ByteStringBuffer, extract the bytes.
            if (iv && typeof iv.getBytes === 'function') {
                return iv.getBytes();
            }
            // Fallback – try to create a forge buffer from it.
            return node_forge.util.createBuffer(iv).getBytes();
        })(mode._iv);

        const internalInBlockBytes = (function(inBlock) {
            if (typeof inBlock === 'string') return inBlock;
            if (Array.isArray(inBlock) || (inBlock && typeof inBlock.length === 'number')) {
                return String.fromCharCode.apply(null, inBlock);
            }
            if (inBlock && typeof inBlock.getBytes === 'function') {
                return inBlock.getBytes();
            }
            return node_forge.util.createBuffer(inBlock).getBytes();
        })(mode._inBlock);

        // The expected binary string representation of the IV
        const expectedIv = ivBuffer.getBytes();

        // Verify that the internal IV matches the provided IV
        assert.strictEqual(internalIvBytes, expectedIv,
            'Internal _iv should match the provided IV');

        // Verify that the input block is a copy of the IV
        assert.strictEqual(internalInBlockBytes, expectedIv,
            'Internal _inBlock should be a copy of the IV');

        // No partial bytes should be pending after start
        assert.strictEqual(mode._partialBytes, 0,
            'Partial bytes should be zero after start');

        done();
    });
});