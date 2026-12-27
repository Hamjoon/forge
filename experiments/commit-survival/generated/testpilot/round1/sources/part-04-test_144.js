let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.cfb', function(done) {
        // Prepare key, IV and plaintext
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(16); // 128‑bit IV
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        const encryptCipher = node_forge.cipher.createCipher('AES-CFB', key);
        encryptCipher.start({ iv: iv });
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encFinished = encryptCipher.finish();
        assert.strictEqual(encFinished, true, 'Encryption should finish successfully');
        const encrypted = encryptCipher.output.getBytes();

        // ---------- Decryption ----------
        const decryptCipher = node_forge.cipher.createDecipher('AES-CFB', key);
        decryptCipher.start({ iv: iv });
        decryptCipher.update(node_forge.util.createBuffer(encrypted));
        const decFinished = decryptCipher.finish();
        assert.strictEqual(decFinished, true, 'Decryption should finish successfully');
        const decrypted = decryptCipher.output.getBytes();

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        // ---------- Direct mode inspection ----------
        // The CFB mode factory should return an object with encrypt/decrypt functions
        const cfbMode = node_forge.cipher.modes.cfb({ blockSize: 16 });
        assert.ok(cfbMode, 'CFB mode object should be created');
        assert.strictEqual(typeof cfbMode.encrypt, 'function', 'CFB mode should have an encrypt function');
        assert.strictEqual(typeof cfbMode.decrypt, 'function', 'CFB mode should have a decrypt function');

        done();
    });
});