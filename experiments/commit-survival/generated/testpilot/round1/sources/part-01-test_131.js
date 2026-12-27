let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.BlockCipher.prototype.start', function(done) {
        // Prepare a random key and IV for AES-CBC (16‑byte key, 16‑byte IV)
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Positive test: encrypt & decrypt ----------
        // Create and start the cipher
        const cipher = node_forge.cipher.createCipher('AES-CBC', key);
        cipher.start({ iv: iv });
        cipher.update(node_forge.util.createBuffer(plaintext));
        const encryptOk = cipher.finish();
        assert.strictEqual(encryptOk, true, 'Cipher should finish successfully');

        const encrypted = cipher.output.getBytes();

        // Create and start the decipher with the same IV
        const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
        decipher.start({ iv: iv });
        decipher.update(node_forge.util.createBuffer(encrypted));
        const decryptOk = decipher.finish();
        assert.strictEqual(decryptOk, true, 'Decipher should finish successfully');

        const decrypted = decipher.output.getBytes();
        assert.strictEqual(decrypted, plaintext, 'Decrypted text must match the original plaintext');

        // ---------- Negative test: missing IV ----------
        const badCipher = node_forge.cipher.createCipher('AES-CBC', key);
        assert.throws(
            () => {
                // Omit the iv option entirely – start should throw because options are undefined
                badCipher.start();   // <-- no argument supplied
            },
            /iv/,
            'Calling start without an iv should throw an error'
        );

        done();
    });
});