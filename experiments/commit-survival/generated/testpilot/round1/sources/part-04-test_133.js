let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ecb', function(done) {
        // Test with default options (no arguments)
        let ecbDefault = new node_forge.cipher.modes.ecb();
        assert.strictEqual(ecbDefault.name, 'ECB', 'name should be ECB');
        assert.strictEqual(ecbDefault.cipher, undefined, 'cipher should be undefined when not provided');
        assert.strictEqual(ecbDefault.blockSize, 16, 'default blockSize should be 16');
        assert.strictEqual(ecbDefault._ints, 4, '_ints should be blockSize/4');
        assert.strictEqual(ecbDefault._inBlock.length, 4, '_inBlock length should match _ints');
        assert.strictEqual(ecbDefault._outBlock.length, 4, '_outBlock length should match _ints');

        // Test with custom options
        let opts = {cipher: 'AES', blockSize: 32};
        let ecbCustom = new node_forge.cipher.modes.ecb(opts);
        assert.strictEqual(ecbCustom.name, 'ECB', 'name should still be ECB');
        assert.strictEqual(ecbCustom.cipher, 'AES', 'cipher should be set from options');
        assert.strictEqual(ecbCustom.blockSize, 32, 'blockSize should be taken from options');
        assert.strictEqual(ecbCustom._ints, 8, '_ints should be blockSize/4');
        assert.strictEqual(ecbCustom._inBlock.length, 8, '_inBlock length should match _ints');
        assert.strictEqual(ecbCustom._outBlock.length, 8, '_outBlock length should match _ints');

        done();
    });
});