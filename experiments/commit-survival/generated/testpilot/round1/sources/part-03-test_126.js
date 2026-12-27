let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ecb.prototype.decrypt', function(done) {
        // Prepare key and plaintext
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // Encrypt using AES‑ECB
        const cipher = node_forge.cipher.createCipher('AES-ECB', key);
        cipher.start();
        cipher.update(node_forge.util.createBuffer(plaintext));
        cipher.finish();
        const encrypted = cipher.output; // ByteBuffer

        // Decrypt using AES‑ECB (this internally calls ecb.prototype.decrypt)
        const decipher = node_forge.cipher.createDecipher('AES-ECB', key);
        decipher.start();
        decipher.update(encrypted);
        decipher.finish();
        const decrypted = decipher.output; // ByteBuffer

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted.toString(), plaintext);
        done();
    });
});