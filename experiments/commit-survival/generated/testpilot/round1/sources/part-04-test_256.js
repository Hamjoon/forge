let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.ed25519.generateKeyPair', function(done) {
        const ed25519 = node_forge.pki.ed25519;
        const constants = ed25519.constants;

        // 1. Generate without a seed – should produce keys of correct length
        const kpRandom = ed25519.generateKeyPair();
        assert.ok(kpRandom.publicKey);
        assert.ok(kpRandom.privateKey);
        assert.strictEqual(kpRandom.publicKey.length, constants.PUBLIC_KEY_BYTE_LENGTH,
            'public key length should match constant');
        assert.strictEqual(kpRandom.privateKey.length, constants.PRIVATE_KEY_BYTE_LENGTH,
            'private key length should match constant');

        // 2. Generate with a known binary string seed – deterministic output
        const seedString = '\0'.repeat(constants.SEED_BYTE_LENGTH); // 32 zero bytes
        const kp1 = ed25519.generateKeyPair({seed: seedString});
        const kp2 = ed25519.generateKeyPair({seed: seedString});
        assert.deepStrictEqual(kp1.publicKey, kp2.publicKey,
            'public keys generated from same seed string must be identical');
        assert.deepStrictEqual(kp1.privateKey, kp2.privateKey,
            'private keys generated from same seed string must be identical');

        // 3. Generate with a Uint8Array seed – deterministic output
        const seedArray = new Uint8Array(constants.SEED_BYTE_LENGTH);
        // fill with incremental values 0..31
        for (let i = 0; i < seedArray.length; ++i) seedArray[i] = i;
        const kp3 = ed25519.generateKeyPair({seed: seedArray});
        const kp4 = ed25519.generateKeyPair({seed: seedArray});
        assert.deepStrictEqual(kp3.publicKey, kp4.publicKey,
            'public keys generated from same Uint8Array seed must be identical');
        assert.deepStrictEqual(kp3.privateKey, kp4.privateKey,
            'private keys generated from same Uint8Array seed must be identical');

        // 4. Invalid seed length (string) should throw TypeError
        const badSeedString = 'short';
        assert.throws(() => {
            ed25519.generateKeyPair({seed: badSeedString});
        }, TypeError, 'should throw TypeError for wrong‑length seed string');

        // 5. Invalid seed type (number) should throw TypeError
        assert.throws(() => {
            ed25519.generateKeyPair({seed: 12345});
        }, TypeError, 'should throw TypeError for non‑string/Uint8Array seed');

        done();
    });
});