let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.modes.gcm.prototype.ghash', function(done) {
        const util = node_forge.util;
        const gcm = new node_forge.cipher.modes.gcm();

        // Helper: a 16‑byte zero block
        const zeroBlock = util.hexToBytes('00000000000000000000000000000000');

        // Test 1: GHASH with a zero X block should leave Y unchanged.
        const H = util.hexToBytes('00112233445566778899aabbccddeeff');
        const Y = util.hexToBytes('ffeeddccbbaa99887766554433221100');
        const result1 = gcm.ghash(H, Y, zeroBlock);
        assert.strictEqual(result1, Y, 'GHASH with zero X should return Y unchanged');

        // Test 2: GHASH with zero Y and zero X should return a zero block.
        const result2 = gcm.ghash(H, zeroBlock, zeroBlock);
        assert.strictEqual(result2, zeroBlock, 'GHASH with zero Y and zero X should return zero block');

        done();
    });
});