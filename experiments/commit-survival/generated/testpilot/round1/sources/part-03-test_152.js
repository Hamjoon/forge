let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.gcm.prototype.start', function(done) {
        // Helper to create a simple AES key (hex → raw bytes)
        const key = node_forge.util.createBuffer('00112233445566778899aabbccddeeff', 'hex');

        // 1. Missing IV should throw
        const cipher1 = node_forge.cipher.createCipher('AES-GCM', key);
        assert.throws(() => {
            cipher1.start({}); // no iv
        }, /Invalid IV parameter/);

        // 2. Decrypt mode with mismatched tag length should throw
        const iv = node_forge.util.createBuffer('0102030405060708090a0b0c', 'hex'); // 12‑byte IV
        const wrongTag = node_forge.util.createBuffer('deadbeef', 'hex'); // 4 bytes instead of 16
        const cipher2 = node_forge.cipher.createCipher('AES-GCM', key);
        assert.throws(() => {
            cipher2.start({
                iv: iv,
                decrypt: true,
                tag: wrongTag,
                tagLength: 128 // expects 16‑byte tag
            });
        }, /Authentication tag does not match tag length/);

        // 3. Proper start with 96‑bit IV (default tag length)
        const cipher3 = node_forge.cipher.createCipher('AES-GCM', key);
        const iv96 = node_forge.util.createBuffer('0102030405060708090a0b0c', 'hex');
        const additional = node_forge.util.createBuffer('feedfacedeadbeeffeedfacedeadbeefabaddad2', 'hex');
        cipher3.start({
            iv: iv96,
            additionalData: additional
            // tagLength omitted -> defaults to 128
        });
        const mode3 = cipher3.mode; // GCM mode instance
        // Verify defaults and internal state
        assert.strictEqual(mode3._tagLength, 128, 'default tag length should be 128');
        assert.ok(Array.isArray(mode3._j0) && mode3._j0.length === 4, '_j0 should be an array of 4 ints');
        assert.ok(Array.isArray(mode3._inBlock) && mode3._inBlock.length === 4, '_inBlock should be an array of 4 ints');
        assert.strictEqual(mode3._partialBytes, 0, '_partialBytes should be 0 after start');

        // 4. Proper start with non‑96‑bit IV (e.g., 8‑byte IV)
        const cipher4 = node_forge.cipher.createCipher('AES-GCM', key);
        const iv8 = node_forge.util.createBuffer('a1b2c3d4e5f60708', 'hex'); // 8 bytes
        cipher4.start({
            iv: iv8,
            additionalData: additional,
            tagLength: 64 // use a different tag length
        });
        const mode4 = cipher4.mode;
        assert.strictEqual(mode4._tagLength, 64, 'custom tag length should be respected');
        assert.ok(Array.isArray(mode4._j0) && mode4._j0.length === 4, '_j0 should be computed for non‑96‑bit IV');
        assert.ok(Array.isArray(mode4._inBlock) && mode4._inBlock.length === 4, '_inBlock should be computed for non‑96‑bit IV');

        done();
    });
});