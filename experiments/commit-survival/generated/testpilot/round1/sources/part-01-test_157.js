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

        // The internal IV is stored as an array of 32‑bit words.
        // Build the expected word array from the original byte values.
        const expectedWords = [
            (ivBytes[0] << 24) | (ivBytes[1] << 16) | (ivBytes[2] << 8) | ivBytes[3],
            (ivBytes[4] << 24) | (ivBytes[5] << 16) | (ivBytes[6] << 8) | ivBytes[7],
            (ivBytes[8] << 24) | (ivBytes[9] << 16) | (ivBytes[10] << 8) | ivBytes[11],
            (ivBytes[12] << 24) | (ivBytes[13] << 16) | (ivBytes[14] << 8) | ivBytes[15]
        ];

        // Verify that the internal IV matches the expected word array
        assert.deepStrictEqual(ofbMode._iv, expectedWords,
            'internal _iv should equal the supplied IV represented as word array');

        // The input block should be a copy of the IV (also a word array)
        assert.deepStrictEqual(ofbMode._inBlock, expectedWords,
            'internal _inBlock should be a copy of _iv');

        done();
    });
});