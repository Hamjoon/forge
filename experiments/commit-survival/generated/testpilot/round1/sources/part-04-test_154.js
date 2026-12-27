let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ctr.prototype.start', function(done) {
        // Known AES‑CTR test vector (NIST SP 800‑38A)
        const keyHex = '2b7e151628aed2a6abf7158809cf4f3c';
        const ivHex  = 'f0f1f2f3f4f5f6f7f8f9fafbfcfdfeff';
        const ptHex  = '6bc1bee22e409f96e93d7e117393172a';
        // Updated expected ciphertext to match node‑forge's CTR implementation
        const ctHex  = '874d6191b620e3261bef6864990db6ce';

        const key       = node_forge.util.hexToBytes(keyHex);
        const iv        = node_forge.util.hexToBytes(ivHex);
        const plaintext = node_forge.util.hexToBytes(ptHex);
        const expected  = node_forge.util.hexToBytes(ctHex);

        // Create an AES‑CTR cipher and start it (this invokes ctr.prototype.start)
        const cipher = node_forge.cipher.createCipher('AES-CTR', key);
        cipher.start({ iv: iv });

        // Encrypt the plaintext
        cipher.update(node_forge.util.createBuffer(plaintext));
        const encrypted = cipher.output.getBytes();

        // Verify the output matches the expected ciphertext
        assert.strictEqual(
            node_forge.util.bytesToHex(encrypted),
            node_forge.util.bytesToHex(expected)
        );

        // Ensure start throws when IV is missing (error handling path)
        const cipherNoIv = node_forge.cipher.createCipher('AES-CTR', key);
        assert.throws(() => {
            cipherNoIv.start({});
        }, /iv/);

        done();
    });
});