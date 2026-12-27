let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.des.Algorithm', function(done) {
        // Create a DES algorithm instance
        const alg = new node_forge.des.Algorithm('DES', 'CBC');

        // Verify basic properties
        assert.strictEqual(alg.name, 'DES');
        assert.strictEqual(alg.mode, 'CBC');
        // DES block size is 8 bytes (64 bits)
        assert.strictEqual(alg.blockSize, 8);
        // DES key size is 8 bytes (56‑bit key + parity)
        assert.strictEqual(alg.keySize, 8);

        // ----- Round‑trip encryption/decryption test -----
        // 8‑byte key and IV (required for DES‑CBC)
        const key = node_forge.util.createBuffer('01234567');
        const iv  = node_forge.util.createBuffer('12345678');

        // Plaintext (exactly one block)
        const plaintext = node_forge.util.createBuffer('ABCDEFGH');

        // Encrypt
        const cipher = node_forge.cipher.createCipher('DES-CBC', key);
        cipher.start({ iv: iv });
        cipher.update(plaintext);
        cipher.finish();
        const encrypted = cipher.output.getBytes();

        // Decrypt
        const decipher = node_forge.cipher.createDecipher('DES-CBC', key);
        decipher.start({ iv: iv });
        decipher.update(node_forge.util.createBuffer(encrypted));
        decipher.finish();
        const decrypted = decipher.output.getBytes();

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted, 'ABCDEFGH');

        done();
    });
});