let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.ecb.prototype.encrypt', function(done) {
        const forge = node_forge;

        // generate a random 16‑byte key for AES‑128
        const key = forge.random.getBytesSync(16);

        // ---------- Test 1: insufficient input (should return true and produce no output) ----------
        // low‑level mode API works directly on buffers
        const shortCipher = forge.cipher.createCipher('AES-ECB', key);
        const ecbMode = shortCipher.mode;
        const shortInput = forge.util.createBuffer('12345678'); // 8 bytes < block size (16)
        const shortOutput = forge.util.createBuffer();
        const ret = ecbMode.encrypt(shortInput, shortOutput, false);
        assert.strictEqual(ret, true, 'encrypt should return true for insufficient input');
        assert.strictEqual(shortOutput.length(), 0, 'output should remain empty for insufficient input');

        // ---------- Test 2: exact‑block encryption ----------
        const plainText = '1234567890abcdef'; // 16 bytes
        const input = forge.util.createBuffer(plainText);

        // use the high‑level API (start → update → finish) which is the recommended way
        const cipher = forge.cipher.createCipher('AES-ECB', key);
        cipher.start();                     // ECB does not need an IV
        cipher.update(input);
        const finishedEnc = cipher.finish();
        assert.strictEqual(finishedEnc, true, 'cipher.finish() should succeed');

        const encrypted = cipher.output;    // a forge ByteBuffer
        assert.strictEqual(encrypted.length(), 16, 'output should contain one encrypted block');

        // Decrypt the ciphertext to verify correctness
        const decipher = forge.cipher.createDecipher('AES-ECB', key);
        decipher.start();                   // ECB does not need an IV
        decipher.update(encrypted);
        const finishedDec = decipher.finish();
        assert.strictEqual(finishedDec, true, 'decipher.finish() should succeed');

        const decrypted = decipher.output.getBytes();
        assert.strictEqual(decrypted, plainText, 'decrypted text should match the original plaintext');

        done();
    });
});