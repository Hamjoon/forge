let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.cfb.prototype.encrypt', function(done) {
        // --- Prepare deterministic test vectors ---
        const crypto = require('crypto');

        // 128‑bit zero key and IV
        const keyBuf = Buffer.alloc(16, 0);
        const ivBuf  = Buffer.alloc(16, 0);
        const plaintext = Buffer.from('Test message for CFB mode');

        // Expected ciphertext using Node's native crypto (AES‑128‑CFB)
        const nativeCipher = crypto.createCipheriv('aes-128-cfb', keyBuf, ivBuf);
        const expected = Buffer.concat([
            nativeCipher.update(plaintext),
            nativeCipher.final()
        ]);

        // --- Encrypt using node‑forge (which internally calls the CFB encrypt method) ---
        // Convert binary buffers to forge's internal byte strings
        const keyBytes = node_forge.util.createBuffer(keyBuf.toString('binary'));
        const ivBytes  = node_forge.util.createBuffer(ivBuf.toString('binary'));

        const forgeCipher = node_forge.cipher.createCipher('AES-CFB', keyBytes);
        forgeCipher.start({ iv: ivBytes });
        forgeCipher.update(node_forge.util.createBuffer(plaintext.toString('binary')));
        const finished = forgeCipher.finish();

        // Ensure the encryption process reported success
        assert.strictEqual(finished, true, 'forge cipher should finish successfully');

        // Convert forge output (binary string) back to a Buffer for comparison
        const forgeOutput = Buffer.from(forgeCipher.output.getBytes(), 'binary');

        // --- Verify that forge's output matches the native implementation ---
        assert.strictEqual(forgeOutput.length, expected.length, 'ciphertext length should match');
        assert.deepStrictEqual(forgeOutput, expected, 'forge CFB encryption should match Node crypto output');

        done();
    });
});