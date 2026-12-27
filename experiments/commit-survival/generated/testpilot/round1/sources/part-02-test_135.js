let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.ecb.prototype.encrypt', function(done) {
        const forge = node_forge;

        // generate a random 16‑byte key for AES‑128
        const key = forge.random.getBytesSync(16);

        // create an AES‑ECB cipher (the mode object is exposed as .mode)
        const cipher = forge.cipher.createCipher('AES-ECB', key);
        const ecbMode = cipher.mode;

        // ---------- Test 1: insufficient input (should return true and produce no output) ----------
        const shortInput = forge.util.createBuffer('12345678'); // 8 bytes < block size (16)
        const shortOutput = forge.util.createBuffer();
        const ret = ecbMode.encrypt(shortInput, shortOutput, false);
        assert.strictEqual(ret, true, 'encrypt should return true for insufficient input');
        assert.strictEqual(shortOutput.length(), 0, 'output should remain empty for insufficient input');

        // ---------- Test 2: exact‑block encryption ----------
        const plainText = '1234567890abcdef'; // 16 bytes
        const input = forge.util.createBuffer(plainText);
        const output = forge.util.createBuffer();

        // encrypt a full block; finish flag true so the block is processed
        ecbMode.encrypt(input, output, true);
        assert.strictEqual(output.length(), 16, 'output should contain one encrypted block');

        // Decrypt the ciphertext to verify correctness
        const decipher = forge.cipher.createDecipher('AES-ECB', key);
        decipher.start(); // ECB does not need an IV
        decipher.update(output);
        const finished = decipher.finish();
        assert.strictEqual(finished, true, 'decipher.finish() should succeed');

        const decrypted = decipher.output.getBytes();
        assert.strictEqual(decrypted, plainText, 'decrypted text should match the original plaintext');

        done();
    });
});