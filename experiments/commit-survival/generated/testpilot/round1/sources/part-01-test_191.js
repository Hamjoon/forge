let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.rsa.createKeyPairGenerationState', function(done) {
        // Allow a bit more time for key generation on slower CI runners
        this.timeout(15000);

        const bits = 512;               // small size for a fast test
        const e = 0x10001;               // common public exponent
        const state = node_forge.pki.rsa.createKeyPairGenerationState(bits, e);

        // Run the generation in small steps until it reports completion.
        function stepGeneration() {
            // Run for up to 50 ms per step.
            const finished = state.step(50);
            if (finished) {
                // The state should now contain a complete keypair.
                const keypair = state.keypair;
                assert(keypair, 'Keypair should be defined after generation');
                assert(keypair.privateKey, 'Private key should be present');
                assert(keypair.publicKey, 'Public key should be present');

                // Basic sanity checks on the generated keys.
                const n = keypair.privateKey.n; // modulus
                assert(n, 'Modulus (n) should be defined');
                // The modulus bit length should be close to the requested size.
                // Allow a small tolerance because the most‑significant bit may be zero.
                assert(
                    n.bitLength() >= bits - 1,
                    `Modulus bit length (${n.bitLength()}) should be at least ${bits - 1}`
                );

                done();
            } else {
                // Continue stepping without blocking the event loop.
                setImmediate(stepGeneration);
            }
        }

        // Kick off the stepping process.
        stepGeneration();
    });
});