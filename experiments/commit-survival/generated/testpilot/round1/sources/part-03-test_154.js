let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.modes.gcm.prototype.start', function(done) {
        // generate a random 128‑bit key and a 96‑bit IV (recommended for GCM)
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(12);
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        const cipher = node_forge.cipher.createCipher('AES-GCM', key);
        // start() should accept an object with at least an iv property
        cipher.start({ iv: iv });
        cipher.update(node_forge.util.createBuffer(plaintext));
        const encryptOk = cipher.finish();
        assert.strictEqual(encryptOk, true, 'Encryption should finish successfully');

        // encrypted data and authentication tag
        const encrypted = cipher.output.getBytes();
        const tag = cipher.mode.tag.getBytes();

        // ---------- Decryption ----------
        const decipher = node_forge.cipher.createDecipher('AES-GCM', key);
        // start() must receive the same iv and the tag from encryption
        decipher.start({ iv: iv, tag: tag });
        decipher.update(node_forge.util.createBuffer(encrypted));
        const decryptOk = decipher.finish();
        assert.strictEqual(decryptOk, true, 'Decryption should finish successfully');

        const decrypted = decipher.output.getBytes();
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        done();
    });
});