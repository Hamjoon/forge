let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.aes.createDecryptionCipher', function(done) {
        // Generate a random 128‑bit key and IV
        const key = forge.random.getBytesSync(16);
        const iv  = forge.random.getBytesSync(16);
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        const encryptCipher = forge.cipher.createCipher('AES-CBC', key);
        // `start` expects the IV as a byte string (or a ByteBuffer).  Using the raw
        // string works for encryption, but we wrap it in a ByteBuffer for consistency.
        encryptCipher.start({ iv: forge.util.createBuffer(iv) });
        encryptCipher.update(forge.util.createBuffer(plaintext));
        encryptCipher.finish();
        const encryptedBytes = encryptCipher.output.getBytes();

        // ---------- Decryption using aes.createDecryptionCipher ----------
        // `createDecryptionCipher` expects the key as a byte string and the mode.
        const decryptCipher = forge.aes.createDecryptionCipher(key, 'CBC');
        // The IV must be supplied as a ByteBuffer; otherwise `iv.length()` is called
        // internally and a plain string causes the “iv.length is not a function” error.
        decryptCipher.start({ iv: forge.util.createBuffer(iv) });
        decryptCipher.update(forge.util.createBuffer(encryptedBytes));
        const finished = decryptCipher.finish();
        const decrypted = decryptCipher.output.getBytes();

        // Verify that decryption succeeded and matches the original plaintext
        assert.strictEqual(finished, true, 'Decryption should finish successfully');
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        done();
    });
});