let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.aes.Algorithm', function(done) {
        // Create an AES algorithm instance using CBC mode
        const algo = new node_forge.aes.Algorithm('AES-CBC', node_forge.cipher.modes.cbc);
        
        // Verify that the constructor set the expected properties
        assert.strictEqual(algo.name, 'AES-CBC', 'Algorithm name should be set');
        assert.ok(algo.mode, 'Algorithm mode should be instantiated');
        assert.strictEqual(typeof algo.mode.encrypt, 'function', 'Mode should have an encrypt function');
        assert.strictEqual(typeof algo.mode.decrypt, 'function', 'Mode should have a decrypt function');
        assert.strictEqual(algo._init, false, '_init flag should be false after construction');
        
        // Ensure that encrypt and decrypt are callable (no error on a dummy block)
        const dummyIn = new Uint8Array(16);
        const dummyOut = new Uint8Array(16);
        // The encrypt/decrypt functions expect blockSize bytes; they will just run without error
        algo.mode.encrypt(dummyIn, dummyOut);
        algo.mode.decrypt(dummyIn, dummyOut);
        
        done();
    });
});