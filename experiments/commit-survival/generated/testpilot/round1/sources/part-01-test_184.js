let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.aes.Algorithm', function(done) {
        // Create an AES algorithm instance using CBC mode
        const algo = new forge.aes.Algorithm('AES-CBC', forge.cipher.modes.cbc);

        // Verify that the constructor set the expected properties
        assert.strictEqual(algo.name, 'AES-CBC', 'Algorithm name should be set');
        assert.ok(algo.mode, 'Algorithm mode should be instantiated');
        assert.strictEqual(typeof algo.mode.encrypt, 'function', 'Mode should have an encrypt function');
        assert.strictEqual(typeof algo.mode.decrypt, 'function', 'Mode should have a decrypt function');
        assert.strictEqual(algo._init, false, '_init flag should be false after construction');

        // Ensure that encrypt and decrypt are callable (no error on a dummy block)
        // forge's mode functions expect ByteBuffer objects, not raw Uint8Array.
        const dummyIn  = forge.util.createBuffer(new Uint8Array(16));
        const dummyOut = forge.util.createBuffer(new Uint8Array(16));

        // The encrypt/decrypt functions expect blockSize bytes; they will just run without error
        algo.mode.encrypt(dummyIn, dummyOut);
        algo.mode.decrypt(dummyIn, dummyOut);

        done();
    });
});