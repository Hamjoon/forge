let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.rsa.generateKeyPair', function(done) {
        // --- Synchronous generation (no callback) ---
        const syncKeypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        assert(syncKeypair, 'syncKeypair should be returned');
        assert(syncKeypair.privateKey, 'privateKey should exist (sync)');
        assert(syncKeypair.publicKey, 'publicKey should exist (sync)');
        // Verify that public and private components match
        assert.strictEqual(
            syncKeypair.privateKey.n.toString(16),
            syncKeypair.publicKey.n.toString(16),
            'modulus n should match (sync)'
        );
        assert.strictEqual(
            syncKeypair.privateKey.e.toString(16),
            syncKeypair.publicKey.e.toString(16),
            'public exponent e should match (sync)'
        );

        // --- Asynchronous generation (callback) ---
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, asyncKeypair) {
            assert.ifError(err);
            assert(asyncKeypair, 'asyncKeypair should be returned');
            assert(asyncKeypair.privateKey, 'privateKey should exist (async)');
            assert(asyncKeypair.publicKey, 'publicKey should exist (async)');

            // Verify that public and private components match
            assert.strictEqual(
                asyncKeypair.privateKey.n.toString(16),
                asyncKeypair.publicKey.n.toString(16),
                'modulus n should match (async)'
            );
            assert.strictEqual(
                asyncKeypair.privateKey.e.toString(16),
                asyncKeypair.publicKey.e.toString(16),
                'public exponent e should match (async)'
            );

            done();
        });
    });
});