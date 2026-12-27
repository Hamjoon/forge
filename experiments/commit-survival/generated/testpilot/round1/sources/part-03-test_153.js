let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.gcm.prototype.start', function(done) {
        const forge = node_forge;

        // 1. Missing IV should throw an error.
        const key = forge.random.getBytesSync(16); // 128‑bit AES key
        const cipherMissingIv = forge.cipher.createCipher('AES-GCM', key);
        assert.throws(() => {
            cipherMissingIv.start({});
        }, /Invalid IV parameter/);

        // 2. Decrypt start with a tag whose length does not match the default tag length (128 bits) should throw.
        const iv = forge.random.getBytesSync(12); // 96‑bit IV (recommended)
        const badTag = forge.util.createBuffer('12345678').bytes(); // 8‑byte tag (64 bits)
        const decipherBadTag = forge.cipher.createDecipher('AES-GCM', key);
        assert.throws(() => {
            decipherBadTag.start({iv: iv, decrypt: true, tag: badTag});
        }, /Authentication tag does not match tag length/);

        // 3. Proper start should initialise internal state without throwing.
        const cipher = forge.cipher.createCipher('AES-GCM', key);
        const additionalData = 'extra-auth-data';
        cipher.start({iv: iv, additionalData: additionalData});

        // Access the underlying GCM mode object.
        const mode = cipher.mode; // `mode` is an instance of node_forge.cipher.modes.gcm
        assert.ok(mode, 'GCM mode instance should exist');

        // Verify that the J0 (pre‑counter) block was generated.
        assert.ok(Array.isArray(mode._j0), '_j0 should be an array');
        assert.strictEqual(mode._j0.length, 4, '_j0 should contain 4 32‑bit words');

        // Verify that the initial counter block is set.
        assert.ok(Array.isArray(mode._inBlock), '_inBlock should be an array');
        assert.strictEqual(mode._inBlock.length, 4, '_inBlock should contain 4 32‑bit words');

        // No tag should be generated yet.
        assert.strictEqual(mode.tag, null, 'tag should be null after start');

        done();
    });
});