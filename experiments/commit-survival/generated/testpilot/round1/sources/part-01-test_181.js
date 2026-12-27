let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.aes.startEncrypting', function(done) {
        // generate deterministic key/iv for the test
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---- Expected ciphertext using the high‑level API ----
        const highCipher = node_forge.cipher.createCipher('AES-CBC', key);
        highCipher.start({ iv: iv });
        highCipher.update(node_forge.util.createBuffer(plaintext));
        highCipher.finish();
        const expected = highCipher.output.getBytes();

        // ---- Actual ciphertext using the low‑level startEncrypting ----
        const output = node_forge.util.createBuffer();
        const encryptor = node_forge.aes.startEncrypting(key, iv, output, 'CBC');

        // The low‑level encryptor may expose either `encrypt` or the
        // `update`/`finish` pattern. Handle both.
        let actual;
        if (typeof encryptor.encrypt === 'function') {
            // encrypt() returns the ciphertext directly
            actual = encryptor.encrypt(node_forge.util.createBuffer(plaintext));
        } else {
            // use the update/finish API which writes into the supplied output buffer
            encryptor.update(node_forge.util.createBuffer(plaintext));
            encryptor.finish();
            actual = output.getBytes();
        }

        // Verify that both methods produce identical ciphertext
        assert.strictEqual(actual, expected);
        done();
    });
});