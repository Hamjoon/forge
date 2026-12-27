let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.ofb.prototype.start', function(done) {
        // Create an OFB mode instance with a block size of 16 bytes
        const ofbMode = new node_forge.cipher.modes.ofb(16);

        // 1. Verify that an error is thrown when the IV option is missing
        assert.throws(
            () => { ofbMode.start({}); },
            /Invalid IV parameter/
        );

        // 2. Prepare a valid IV (16 bytes) as a binary string
        const ivBytes = Array.from({ length: 16 }, (_, i) => i);
        const iv = String.fromCharCode(...ivBytes);

        // 3. Call start with a proper IV and verify internal state
        ofbMode.start({ iv: iv });

        // The partial byte counter should be reset to 0
        assert.strictEqual(ofbMode._partialBytes, 0, 'partialBytes should be 0 after start');

        // The internal IV should match the supplied IV (transformIV returns the same string for correct length)
        assert.deepStrictEqual(ofbMode._iv, iv, 'internal _iv should equal the supplied IV');

        // The input block should be a copy of the IV
        assert.deepStrictEqual(ofbMode._inBlock, iv, 'internal _inBlock should be a copy of _iv');

        done();
    });
});