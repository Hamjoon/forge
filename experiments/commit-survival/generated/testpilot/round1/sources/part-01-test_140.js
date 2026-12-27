let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.cbc.prototype.decrypt', function(done) {
        // Generate key and IV
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);
        const plaintext = 'Hello, world! This is a test.';

        // Encrypt the plaintext using AES-CBC (high‑level API)
        const cipher = node_forge.cipher.createCipher('AES-CBC', key);
        cipher.start({ iv: iv });
        cipher.update(node_forge.util.createBuffer(plaintext));
        cipher.finish();
        const encrypted = cipher.output.getBytes();

        // Decrypt using the low‑level CBC mode prototype directly
        const cbc = new node_forge.cipher.modes.cbc();
        // Initialise the internal IV for decryption
        cbc._iv = node_forge.util.createBuffer(iv);
        // Prepare input and output buffers
        const input = node_forge.util.createBuffer(encrypted);
        const output = node_forge.util.createBuffer();

        // Perform the decryption; `finish` flag set to true to flush final block
        cbc.decrypt(input, output, true);
        const decrypted = output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext);
        done();
    });
});