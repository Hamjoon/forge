let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.gcm.prototype.afterFinish', function(done) {
        // Alias for convenience
        const forge = node_forge;

        // Test vectors (simple, deterministic)
        const key = forge.util.createBuffer('00112233445566778899aabbccddeeff', 'hex');
        const iv = forge.util.createBuffer('aabbccddeeff001122334455', 'hex');
        const plaintext = 'Hello World!';
        const additionalData = 'Additional Data';
        const tagLength = 128; // bits

        // ---- Reference encryption using the high‑level API ----
        const cipher = forge.cipher.createCipher('AES-GCM', key);
        cipher.start({
            iv: iv,
            additionalData: additionalData,
            tagLength: tagLength
        });
        cipher.update(forge.util.createBuffer(plaintext));
        const ok = cipher.finish();
        assert.ok(ok, 'Cipher finish should succeed');

        // Expected ciphertext + tag (concatenated)
        const expectedCiphertext = cipher.output.getBytes();
        const expectedTag = cipher.mode.tag.getBytes(); // tag is a buffer
        const expectedCombined = expectedCiphertext + expectedTag;

        // ---- Direct use of the GCM mode and afterFinish ----
        const gcm = new forge.cipher.modes.gcm();
        // Initialise the mode with the same parameters
        gcm.start({
            key: key,
            iv: iv,
            additionalData: additionalData,
            tagLength: tagLength
        });
        // Feed the plaintext
        gcm.update(forge.util.createBuffer(plaintext));
        // Prepare an output buffer for afterFinish
        const out = forge.util.createBuffer();
        // Call afterFinish – it should write ciphertext followed by the tag
        gcm.afterFinish(out, { tagLength: tagLength });

        // Verify that the output matches the reference implementation
        const actualCombined = out.getBytes();
        assert.strictEqual(actualCombined, expectedCombined,
            'afterFinish should produce identical ciphertext+tag as the high‑level API');

        done();
    });
});