let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.rc2.startEncrypting', function(done) {
        // Simple deterministic key/IV and plaintext
        const key = '0123456789abcdef';   // 16‑byte key (RC2 accepts up to 128‑bit)
        const iv  = '12345678';           // 8‑byte IV (RC2 block size)
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        // startEncrypting returns a cipher object with update() and finish()
        const encryptor = node_forge.rc2.startEncrypting(key, iv);
        // feed the plaintext as a ByteStringBuffer
        encryptor.update(node_forge.util.createBuffer(plaintext));
        // finish() returns the encrypted data (ByteStringBuffer or raw string)
        const encrypted = encryptor.finish();

        // ---------- Decryption ----------
        const decryptor = node_forge.rc2.startDecrypting(key, iv);
        decryptor.update(encrypted);
        const decrypted = decryptor.finish();

        // Convert the decrypted result to a plain string for comparison
        const decryptedStr = (decrypted && typeof decrypted.getBytes === 'function')
            ? decrypted.getBytes()
            : decrypted.toString();

        // Verify that the round‑trip yields the original plaintext
        assert.strictEqual(decryptedStr, plaintext);
        done();
    });
});