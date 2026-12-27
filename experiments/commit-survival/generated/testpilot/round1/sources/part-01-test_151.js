let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.cfb.prototype.start', function(done) {
        // Prepare a key and IV (AES block size is 16 bytes)
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);

        // Create a CFB cipher and start it with a valid IV
        const cipher = node_forge.cipher.createCipher('AES-CFB', key);
        cipher.start({ iv: iv });

        // Access the internal mode object to verify internal state
        const mode = cipher._mode;

        // The IV should be stored unchanged (transformIV returns the same value for correct length)
        assert.strictEqual(mode._iv, iv, 'Mode _iv should match the supplied IV');
        // _inBlock should be a copy of the IV
        assert.strictEqual(mode._inBlock, iv, 'Mode _inBlock should be a copy of the IV');
        // No partial bytes should be pending after start
        assert.strictEqual(mode._partialBytes, 0, 'Mode _partialBytes should be 0 after start');

        // Verify that calling start without an IV throws the expected error
        const cipherNoIv = node_forge.cipher.createCipher('AES-CFB', key);
        assert.throws(() => {
            cipherNoIv.start({});
        }, /Invalid IV parameter/, 'Missing IV should throw "Invalid IV parameter."');

        done();
    });
});