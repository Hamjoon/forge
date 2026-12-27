let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.ed25519.generateKeyPair', function(done) {
        // Generate a deterministic seed so the test is repeatable
        // (using a fixed seed makes the test deterministic)
        const seed = Buffer.alloc(32, 0); // 32‑byte zeroed seed
        const keypair = node_forge.pki.ed25519.generateKeyPair({seed: seed});

        // Basic sanity checks
        assert(keypair, 'Keypair should be returned');
        assert(keypair.privateKey, 'Private key should exist');
        assert(keypair.publicKey, 'Public key should exist');

        // Verify key lengths (private: 64 bytes, public: 32 bytes)
        const priv = Buffer.from(keypair.privateKey);
        const pub = Buffer.from(keypair.publicKey);
        assert.strictEqual(priv.length, 64, 'Private key should be 64 bytes');
        assert.strictEqual(pub.length, 32, 'Public key should be 32 bytes');

        // Sign a message and verify the signature
        const message = 'test message';
        // Convert the message to a Uint8Array (forge works with raw bytes)
        const msgBytes = node_forge.util.encodeUtf8(message);
        const signature = node_forge.pki.ed25519.sign({
            message: msgBytes,
            privateKey: keypair.privateKey
        });

        const verified = node_forge.pki.ed25519.verify({
            message: msgBytes,
            signature: signature,
            publicKey: keypair.publicKey
        });
        assert.strictEqual(verified, true, 'Signature should verify correctly');

        // Corrupt the signature and ensure verification fails
        const badSig = Buffer.from(signature);
        badSig[0] ^= 0xff; // flip a bit
        const verifiedBad = node_forge.pki.ed25519.verify({
            message: msgBytes,
            signature: badSig,
            publicKey: keypair.publicKey
        });
        assert.strictEqual(verifiedBad, false, 'Corrupted signature should not verify');

        done();
    });
});