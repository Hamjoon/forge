let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.cfb.prototype.start', function(done) {
        // 1. Verify that missing IV throws an error
        let modeNoIv = new node_forge.cipher.modes.cfb();
        assert.throws(() => {
            modeNoIv.start({});
        }, /Invalid IV parameter/);

        // 2. Verify proper initialization when IV is provided
        // Create a 16‑byte IV (block size for CFB is 16 bytes)
        const ivString = '1234567890abcdef'; // 16 characters
        const ivBuffer = node_forge.util.createBuffer(ivString);

        let mode = new node_forge.cipher.modes.cfb();
        // start should not throw
        mode.start({ iv: ivBuffer });

        // The internal IV should be the transformed IV (same as input for correct length)
        const expectedIv = ivBuffer.getBytes(); // binary string representation
        assert.strictEqual(mode._iv, expectedIv, 'Internal _iv should match the provided IV');

        // The input block should be a copy of the IV
        assert.strictEqual(mode._inBlock, expectedIv, 'Internal _inBlock should be a copy of the IV');

        // No partial bytes should be pending after start
        assert.strictEqual(mode._partialBytes, 0, 'Partial bytes should be zero after start');

        done();
    });
});