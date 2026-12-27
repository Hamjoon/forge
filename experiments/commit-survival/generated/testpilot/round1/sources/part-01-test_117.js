let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms[\'3DES-CFB\']', function(done) {
        // Ensure the algorithm exists
        const algo = node_forge.cipher.algorithms['3DES-CFB'];
        assert.ok(algo, '3DES-CFB algorithm should be defined');

        // Generate a random 24‑byte key (3DES) and an 8‑byte IV
        const key = node_forge.random.getBytesSync(24);
        const iv = node_forge.random.getBytesSync(8);

        // Sample plaintext
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        const encryptor = node_forge.cipher.createCipher('3DES-CFB', key);
        encryptor.start({ iv: iv });
        encryptor.update(node_forge.util.createBuffer(plaintext));
        encryptor.finish();
        const encrypted = encryptor.output.getBytes();

        // ---------- Decryption ----------
        const decryptor = node_forge.cipher.createDecipher('3DES-CFB', key);
        decryptor.start({ iv: iv });
        decryptor.update(node_forge.util.createBuffer(encrypted));
        const success = decryptor.finish();

        // Verify decryption succeeded and matches original plaintext
        assert.ok(success, 'Decryption should finish successfully');
        const decrypted = decryptor.output.toString();
        assert.strictEqual(decrypted, plaintext, 'Decrypted text must equal original plaintext');

        done();
    });
});