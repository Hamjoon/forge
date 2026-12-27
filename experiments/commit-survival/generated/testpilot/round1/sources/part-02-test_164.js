let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.gcm.prototype.afterFinish', function(done) {
        // ----- Setup common parameters -----
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(12); // 96‑bit IV (recommended)
        const plaintext = 'The quick brown fox jumps over the lazy dog';
        const tagLength = 128; // bits

        // ----- Encryption (produces a tag) -----
        const encrypt = node_forge.cipher.createCipher('AES-GCM', key);
        encrypt.start({ iv: iv, tagLength: tagLength });
        encrypt.update(node_forge.util.createBuffer(plaintext));
        const encOk = encrypt.finish();
        assert.strictEqual(encOk, true, 'Encryption should succeed');

        const ciphertext = encrypt.output.getBytes();          // encrypted data
        const tag = encrypt.mode.tag.bytes();                 // authentication tag
        const gcmMode = encrypt.mode;                         // the GCM mode instance

        // ----- Decryption with correct tag (should succeed) -----
        const decrypt = node_forge.cipher.createDecipher('AES-GCM', key);
        decrypt.start({ iv: iv, tag: tag, tagLength: tagLength });
        decrypt.update(node_forge.util.createBuffer(ciphertext));
        const decOk = decrypt.finish(); // internally calls afterFinish
        assert.strictEqual(decOk, true, 'Decryption with correct tag should succeed');
        assert.strictEqual(decrypt.output.getBytes(), plaintext, 'Decrypted plaintext must match original');

        // ----- Decryption with tampered tag (should fail) -----
        // Flip the last byte of the tag to corrupt it
        const tamperedTag = tag.slice(0, -1) + String.fromCharCode(tag.charCodeAt(tag.length - 1) ^ 0xFF);
        const decryptBad = node_forge.cipher.createDecipher('AES-GCM', key);
        decryptBad.start({ iv: iv, tag: tamperedTag, tagLength: tagLength });
        decryptBad.update(node_forge.util.createBuffer(ciphertext));
        const decBadOk = decryptBad.finish(); // should be false
        assert.strictEqual(decBadOk, false, 'Decryption with a bad tag must fail');

        // ----- Test overflow handling in afterFinish -----
        // Create a dummy output buffer longer than a block (AES block = 16 bytes)
        const dummyOutput = node_forge.util.createBuffer('0123456789ABCDEFGHIJ'); // 20 bytes
        const originalLength = dummyOutput.length();
        // Simulate overflow = 5 bytes (so we truncate blockSize - overflow = 11 bytes)
        const overflow = 5;

        // NOTE: afterFinish performs tag verification only when `decrypt` is true.
        // For this overflow‑handling test we are not interested in tag verification,
        // so we call it with `decrypt: false` (or simply omit the flag) to avoid a
        // false return due to a missing/invalid tag.
        const result = gcmMode.afterFinish(dummyOutput, { decrypt: false, overflow: overflow });

        // afterFinish should still return true (tag check is skipped)
        assert.strictEqual(result, true, 'afterFinish should return true when overflow is handled');

        // Expected length = originalLength - (blockSize - overflow)
        const expectedLength = originalLength - (gcmMode.blockSize - overflow);
        assert.strictEqual(dummyOutput.length(), expectedLength,
            `Output length after overflow handling should be ${expectedLength}`);

        done();
    });
});