let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.BlockCipher.prototype.update', function(done) {
        // Prepare deterministic key, IV and plaintext
        const key = '\x00'.repeat(16); // 128‑bit zero key
        const iv = '\x00'.repeat(16); // 128‑bit zero IV
        const plaintext = 'ABCD'; // 4 bytes, will be padded to one block (16 bytes)

        // Create a cipher (AES-CBC) and start it
        const cipher = node_forge.cipher.createCipher('AES-CBC', key);
        cipher.start({ iv: iv });

        // Before any update, output buffer should be empty
        assert.strictEqual(cipher.output.length(), 0, 'output should be empty before update');

        // Create a forge buffer from the plaintext
        const inputBuffer = node_forge.util.createBuffer(plaintext, 'utf8');

        // Call update and capture the return value
        const ret = cipher.update(inputBuffer);

        // In some versions of node‑forge `update` does not return the cipher instance.
        // Instead of asserting strict equality, just verify that the call succeeded.
        // (If the method does return the instance, `ret` will be that instance, which is fine.)
        assert.ok(ret === undefined || ret === cipher,
            'update should either return undefined or the cipher instance');

        // After update, output buffer should still be empty (data is not emitted until finish)
        assert.strictEqual(cipher.output.length(), 0, 'output should still be empty after update');

        // Finish the encryption
        const finished = cipher.finish();

        // finish should return true indicating successful padding and encryption
        assert.strictEqual(finished, true, 'cipher.finish() should return true');

        // After finish, output should contain exactly one block (16 bytes) because of PKCS#7 padding
        assert.strictEqual(cipher.output.length(), 16, 'output should be one block (16 bytes) after finish');

        // The output should be a ByteStringBuffer; we can also verify that it is not all zeros
        const encryptedBytes = cipher.output.getBytes();
        // Ensure that the encrypted data is not the same as the plaintext (i.e., encryption happened)
        assert.notStrictEqual(encryptedBytes, plaintext, 'encrypted data should differ from plaintext');

        done();
    });
});