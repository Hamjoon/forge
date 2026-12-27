let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.createDecipher', function(done) {
        // Parameters
        const algorithm = 'AES-CBC';
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(16);  // 128‑bit IV
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        const cipher = node_forge.cipher.createCipher(algorithm, key);
        cipher.start({ iv: iv });
        cipher.update(node_forge.util.createBuffer(plaintext));
        cipher.finish();
        const encryptedBytes = cipher.output.getBytes();

        // ---------- Decryption ----------
        const decipher = node_forge.cipher.createDecipher(algorithm, key);
        decipher.start({ iv: iv });
        decipher.update(node_forge.util.createBuffer(encryptedBytes));
        const success = decipher.finish(); // returns true on success
        const decrypted = decipher.output.toString();

        // ---------- Assertions ----------
        assert.strictEqual(success, true, 'Decipher should finish successfully');
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original plaintext');

        done();
    });
});