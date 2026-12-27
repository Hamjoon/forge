let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.cbc.prototype.encrypt', function(done) {
        const forge = node_forge;

        // Fixed key and IV (16 bytes each) for deterministic results
        const key = forge.util.hexToBytes('00112233445566778899aabbccddeeff');
        const iv  = forge.util.hexToBytes('0102030405060708090a0b0c0d0e0f10');

        // Plaintext (any length, will be PKCS#7 padded)
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- High‑level encryption (reference) ----------
        const cipherRef = forge.cipher.createCipher('AES-CBC', key);
        cipherRef.start({ iv: iv });
        cipherRef.update(forge.util.createBuffer(plaintext));
        cipherRef.finish();
        const refOutput = cipherRef.output.getBytes();

        // ---------- Low‑level encryption using the CBC mode's encrypt ----------
        // Create a fresh cipher instance and initialise it (sets up the mode)
        const cipherLow = forge.cipher.createCipher('AES-CBC', key);
        cipherLow.start({ iv: iv });

        // Prepare input and output buffers
        const inputBuf  = forge.util.createBuffer(plaintext);
        const outputBuf = forge.util.createBuffer();

        // The low‑level `mode.encrypt` works on a *single* block at a time.
        // We therefore need to call it repeatedly until all data (including the
        // final padded block) has been processed.
        while (inputBuf.length() > 0) {
            // If the remaining data fits in one block we are on the final block
            const isFinal = inputBuf.length() <= cipherLow.mode.blockSize;
            cipherLow.mode.encrypt(inputBuf, outputBuf, isFinal);
        }

        const lowOutput = outputBuf.getBytes();

        // The two ciphertexts must be identical
        assert.strictEqual(lowOutput, refOutput, 'CBC encrypt output differs from reference');

        done();
    });
});