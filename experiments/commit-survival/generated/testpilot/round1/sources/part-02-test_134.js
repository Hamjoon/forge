let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ecb.prototype.encrypt', function(done) {
        const forge = node_forge;
        // Helper to create a buffer from a string
        const createBuf = (str) => forge.util.createBuffer(str, 'raw');

        // 16‑byte zero key and zero plaintext
        const zeroKey = '\0'.repeat(16);
        const zeroPlain = '\0'.repeat(16);

        // Create a cipher in ECB mode
        const cipher = forge.cipher.createCipher('AES-ECB', zeroKey);
        // Start the cipher (ECB does not use an IV)
        cipher.start();

        // ---- Test 1: insufficient input, finish = false ----
        const shortInput = createBuf('\0'.repeat(8)); // 8 bytes < blockSize (16)
        const shortOutput = createBuf('');
        const mode = cipher.mode; // ECB mode object

        // encrypt should return true and not modify output
        const ret = mode.encrypt(shortInput, shortOutput, false);
        assert.strictEqual(ret, true, 'encrypt should return true for insufficient input');
        assert.strictEqual(shortOutput.length(), 0, 'output should remain empty for insufficient input');

        // ---- Test 2: exact block size, finish = true ----
        // Prepare fresh cipher and buffers
        const cipher2 = forge.cipher.createCipher('AES-ECB', zeroKey);
        cipher2.start();               // low‑level mode encrypt does not pad, so no options needed
        const mode2 = cipher2.mode;

        const input = createBuf(zeroPlain);
        const output = createBuf('');

        // Perform low‑level encrypt call
        mode2.encrypt(input, output, true);

        // Compute expected ciphertext using the high‑level API **without padding**
        const referenceCipher = forge.cipher.createCipher('AES-ECB', zeroKey);
        // Disable padding so the high‑level API matches the low‑level raw ECB output
        referenceCipher.start({ padding: false });
        referenceCipher.update(createBuf(zeroPlain));
        referenceCipher.finish();
        const expected = referenceCipher.output.getBytes();

        // Compare the low‑level output with the expected ciphertext
        assert.strictEqual(output.getBytes(), expected, 'ECB encrypt should produce correct ciphertext');

        done();
    });
});