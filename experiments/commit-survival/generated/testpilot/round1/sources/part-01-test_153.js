let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.cfb.prototype.start', function(done) {
        // Generate a random key and IV (16 bytes each for AES-128)
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        const cipher = node_forge.cipher.createCipher('AES-CFB', key);
        // start should initialise the mode with the provided IV
        cipher.start({ iv: iv });
        cipher.update(node_forge.util.createBuffer(plaintext));
        const encFinished = cipher.finish();
        assert.ok(encFinished, 'Encryption should finish successfully');
        const encrypted = cipher.output.getBytes();

        // ---------- Decryption ----------
        const decipher = node_forge.cipher.createDecipher('AES-CFB', key);
        // start should also work for decryption with the same IV
        decipher.start({ iv: iv });
        decipher.update(node_forge.util.createBuffer(encrypted));
        const decFinished = decipher.finish();
        assert.ok(decFinished, 'Decryption should finish successfully');
        const decrypted = decipher.output.getBytes();

        // The decrypted output must match the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original');

        // ---------- Error handling ----------
        // start without an IV should throw an error (the mode requires an IV)
        const badCipher = node_forge.cipher.createCipher('AES-CFB', key);
        // Adjusted regex to be case‑insensitive (or match the actual error text)
        assert.throws(() => {
            badCipher.start({});
        }, /IV/);   // matches "Invalid IV parameter."

        done();
    });
});