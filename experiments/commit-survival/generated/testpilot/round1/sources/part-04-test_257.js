let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.ed25519.generateKeyPair', function(done) {
        // 1. Generate a key pair with a valid 32‑byte seed
        const seed = node_forge.random.getBytesSync(32); // binary string of correct length
        const kp = node_forge.pki.ed25519.generateKeyPair({seed});
        assert(kp.publicKey, 'publicKey should be present');
        assert(kp.privateKey, 'privateKey should be present');
        // NativeBuffer objects expose a .length property equal to the byte length
        assert.strictEqual(kp.publicKey.length, 32, 'public key must be 32 bytes');
        assert.strictEqual(kp.privateKey.length, 64, 'private key must be 64 bytes');

        // 2. Generate a key pair without providing a seed (random seed)
        const kpRandom = node_forge.pki.ed25519.generateKeyPair();
        assert(kpRandom.publicKey, 'publicKey should be present for random generation');
        assert(kpRandom.privateKey, 'privateKey should be present for random generation');
        assert.strictEqual(kpRandom.publicKey.length, 32, 'random public key must be 32 bytes');
        assert.strictEqual(kpRandom.privateKey.length, 64, 'random private key must be 64 bytes');

        // 3. Supplying an invalid seed length should throw a TypeError
        assert.throws(() => {
            node_forge.pki.ed25519.generateKeyPair({seed: 'short'}); // length != 32
        }, TypeError, 'Invalid seed length should throw TypeError');

        done();
    });
});