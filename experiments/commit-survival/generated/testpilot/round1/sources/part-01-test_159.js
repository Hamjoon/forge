let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.ofb.prototype.start', function(done) {
        // generate a random 16‑byte key for AES
        const key = node_forge.random.getBytesSync(16);
        // create an OFB cipher instance
        const cipher = node_forge.cipher.createCipher('AES-OFB', key);

        // ---- Test that missing IV throws an error ----
        assert.throws(() => {
            cipher.start({}); // no iv property
        }, /Invalid IV parameter/);

        // ---- Test proper initialization when IV is supplied ----
        const iv = node_forge.random.getBytesSync(16); // AES block size = 16 bytes
        cipher.start({ iv: iv });

        // The mode object is stored internally; its prototype defines the start method.
        // In node‑forge the internal mode instance is exposed as `cipher.mode` (not `_mode`).
        const mode = cipher.mode; // internal mode instance (OFB)

        // Verify that the IV was transformed and stored correctly.
        // transformIV pads/truncates to blockSize, so length must equal blockSize (16).
        assert.ok(Buffer.isBuffer(mode._iv) || typeof mode._iv === 'string',
            'mode._iv should exist');

        // In node‑forge, binary strings are used; check length in bytes.
        const ivLength = typeof mode._iv === 'string' ? mode._iv.length : mode._iv.length;
        assert.strictEqual(ivLength, 16, 'IV length should be equal to block size (16 bytes)');

        // _inBlock should be a copy of the transformed IV.
        // Since both are binary strings, a simple equality check suffices.
        assert.strictEqual(mode._inBlock, mode._iv, '_inBlock should be a copy of the transformed IV');

        // _partialBytes should be reset to 0.
        assert.strictEqual(mode._partialBytes, 0, '_partialBytes should be initialized to 0');

        done();
    });
});