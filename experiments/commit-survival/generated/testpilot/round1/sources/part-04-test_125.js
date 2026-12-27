let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.createCipher', function(done) {
        // ----- Test a supported algorithm (AES-CBC) -----
        // Create a 16‑byte key (AES‑128)
        const key = node_forge.util.createBuffer('0123456789abcdef');

        // Create the cipher
        const cipher = node_forge.cipher.createCipher('AES-CBC', key);

        // Basic sanity checks
        assert(cipher, 'Cipher should be created');

        // In node‑forge a cipher created with `createCipher` is in *encrypt* mode.
        // The original test checked `cipher.decrypt` which is undefined, causing the failure.
        // We now verify the correct flag.
        assert.strictEqual(cipher.encrypt, true, 'Cipher should be in encrypt mode');

        assert(typeof cipher.algorithm === 'function', 'Cipher should have an algorithm function');

        // Encrypt a short plaintext
        const plaintext = 'hello world';
        const iv = node_forge.util.createBuffer('0000000000000000'); // 16‑byte IV
        cipher.start({ iv: iv });
        cipher.update(node_forge.util.createBuffer(plaintext));
        cipher.finish();
        const encryptedBytes = cipher.output.getBytes();

        // ----- Decrypt the ciphertext to verify correctness -----
        const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
        decipher.start({ iv: iv });
        decipher.update(node_forge.util.createBuffer(encryptedBytes));
        decipher.finish();
        const decrypted = decipher.output.getBytes();
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original plaintext');

        // ----- Test that an unsupported algorithm throws -----
        assert.throws(() => {
            node_forge.cipher.createCipher('UNSUPPORTED-ALG', key);
        }, /Unsupported algorithm/, 'Should throw for unsupported algorithm');

        done();
    });
});