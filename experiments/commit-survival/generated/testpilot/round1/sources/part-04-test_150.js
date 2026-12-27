let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ctr.prototype.start', function(done) {
        // 1. Verify that missing IV throws an error
        const ctrMissingIv = new node_forge.cipher.modes.ctr();
        assert.throws(() => {
            ctrMissingIv.start({});
        }, /Invalid IV parameter/);

        // 2. Verify proper initialization when IV is supplied
        const ctr = new node_forge.cipher.modes.ctr();

        // Use a 16‑byte IV (AES block size). Node‑forge works with binary strings.
        const iv = '1234567890abcdef'; // 16 characters = 16 bytes

        // Call start with the IV
        ctr.start({ iv: iv });

        // The internal block size should be 16 (AES)
        const expectedBlockSize = ctr.blockSize || 16; // fallback to 16 if undefined

        // _iv should be a binary string of length equal to blockSize
        assert.strictEqual(typeof ctr._iv, 'string', '_iv should be a string');
        assert.strictEqual(ctr._iv.length, expectedBlockSize, '_iv length should match block size');

        // _inBlock should be a copy of _iv (different reference, same content)
        assert.strictEqual(typeof ctr._inBlock, 'string', '_inBlock should be a string');
        assert.strictEqual(ctr._inBlock.length, expectedBlockSize, '_inBlock length should match block size');
        assert.notStrictEqual(ctr._inBlock, ctr._iv, '_inBlock should not be the same reference as _iv');
        assert.strictEqual(ctr._inBlock, ctr._iv, 'contents of _inBlock should equal _iv');

        // _partialBytes should be reset to 0
        assert.strictEqual(ctr._partialBytes, 0, '_partialBytes should be 0 after start');

        // Mutate the original IV string to ensure _inBlock is a true copy
        // (strings are immutable in JS, so we simulate by re‑assigning the property)
        ctr._iv = 'aaaaaaaaaaaaaaaa';
        assert.notStrictEqual(ctr._inBlock, ctr._iv, '_inBlock should remain unchanged after _iv is altered');

        done();
    });
});