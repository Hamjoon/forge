let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.modes.cbc.prototype.start', function(done) {
        // Create a CBC mode instance
        let cbc = new node_forge.cipher.modes.cbc();

        // Determine block size (default is 16 for AES)
        const blockSize = cbc.blockSize || 16;

        // Build a valid IV of the correct length
        const iv = new Uint8Array(blockSize);
        for (let i = 0; i < blockSize; ++i) {
            iv[i] = i;
        }

        // First start: provide a proper IV
        cbc.start({ iv: iv });

        // Verify that _iv and _prev are set and identical after the first start
        assert(cbc._iv, '_iv should be set after first start');
        assert(cbc._prev, '_prev should be set after first start');
        assert.deepStrictEqual(cbc._iv, cbc._prev, '_iv and _prev must be equal after first start');

        // Keep a copy of the previous block for later comparison
        const prevCopy = cbc._prev.slice(0);

        // Second start: iv is null, should reuse the previous block
        cbc.start({ iv: null });
        assert.deepStrictEqual(cbc._iv, prevCopy, 'When iv is null, _iv should be a copy of the previous block');

        // Attempt to start without an iv property – should throw
        assert.throws(() => {
            let cbcNoIv = new node_forge.cipher.modes.cbc();
            cbcNoIv.start({});
        }, /Invalid IV parameter/);

        // Attempt to start with iv null but no previous block – should throw
        assert.throws(() => {
            let cbcNullIv = new node_forge.cipher.modes.cbc();
            cbcNullIv.start({ iv: null });
        }, /Invalid IV parameter/);

        done();
    });
});