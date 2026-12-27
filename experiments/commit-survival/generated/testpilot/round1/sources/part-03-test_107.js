let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms[\'DES-CBC\']', function(done) {
        // Retrieve the DES-CBC algorithm constructor
        const DesCbc = node_forge.cipher.algorithms['DES-CBC'];
        assert.ok(DesCbc, 'DES-CBC algorithm should be defined');

        // Instantiate the algorithm and verify basic properties
        const des = new DesCbc();
        assert.strictEqual(des.blockSize, 8, 'DES block size should be 8 bytes');

        // Test vectors (8‑byte key, IV, and plaintext)
        const key = '01234567';          // 8‑byte key
        const iv = '12345678';           // 8‑byte IV
        const plaintext = 'ABCDEFGH';    // 8‑byte plaintext (one block)

        // ----- Encryption -----
        const encryptor = new DesCbc();
        encryptor.start({ iv: iv });
        encryptor.encrypt(key);
        encryptor.update(node_forge.util.createBuffer(plaintext));
        encryptor.finish();
        const ciphertext = encryptor.output.getBytes();

        // ----- Decryption -----
        const decryptor = new DesCbc();
        decryptor.start({ iv: iv });
        decryptor.decrypt(key);
        decryptor.update(node_forge.util.createBuffer(ciphertext));
        decryptor.finish();
        const decrypted = decryptor.output.getBytes();

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        done();
    });
});