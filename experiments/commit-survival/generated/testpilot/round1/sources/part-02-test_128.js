let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.BlockCipher.prototype.update', function(done) {
        // Prepare a deterministic key and IV for AES-CBC (128‑bit key)
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        const cipher = node_forge.cipher.createCipher('AES-CBC', key);
        cipher.start({ iv: iv });

        // Split the plaintext into two parts to force multiple calls to update()
        const part1 = plaintext.slice(0, 20);
        const part2 = plaintext.slice(20);

        // First update with data
        cipher.update(node_forge.util.createBuffer(part1));

        // Call update with no argument – this exercises the branch where input is undefined
        // (the method should simply process any buffered data and not throw)
        cipher.update();

        // Second update with remaining data
        cipher.update(node_forge.util.createBuffer(part2));

        // Finish the encryption
        const encFinished = cipher.finish();
        assert.strictEqual(encFinished, true, 'cipher.finish() should return true');

        const encryptedBytes = cipher.output.getBytes();

        // ---------- Decryption ----------
        const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
        decipher.start({ iv: iv });

        // Decrypt in a single update call (the data is already fully buffered)
        decipher.update(node_forge.util.createBuffer(encryptedBytes));

        const decFinished = decipher.finish();
        assert.strictEqual(decFinished, true, 'decipher.finish() should return true');

        const decrypted = decipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'decrypted text should equal original plaintext');

        done();
    });
});