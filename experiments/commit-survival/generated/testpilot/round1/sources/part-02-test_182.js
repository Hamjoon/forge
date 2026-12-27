let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.rsa.stepKeyPairGenerationState', function (done) {
    // small key size for fast test
    const bits = 256;
    const e = new forge.jsbn.BigInteger('10001', 16); // 65537

    // -----------------------------------------------------------------
    // Forge’s internal RNG exposes `getBytes`, but the RSA step function
    // expects an object with a `nextBytes` method.  Wrap the default RNG
    // so it satisfies that contract.
    // -----------------------------------------------------------------
    const rng = {
      nextBytes: function (num) {
        // `forge.random.getBytes` returns a binary string of length `num`.
        return forge.random.getBytes(num);
      }
    };

    // Initialise the generation state – mirrors Forge’s internal init.
    const state = {
      bits: bits,
      e: e,
      p: null,
      q: null,
      pBits: Math.ceil(bits / 2) + 1,
      qBits: Math.ceil(bits / 2),
      state: 0,
      keys: null,
      pqState: 0,
      num: null,
      rng: rng
    };

    // Run the step function until it reports success.
    // Pass n = -1 to indicate “no step limit”.
    while (!forge.pki.rsa.stepKeyPairGenerationState(state, -1)) {
      // loop until keys are generated
    }

    // At this point `state.keys` should be populated.
    assert(state.keys, 'keys should be generated');
    assert(state.keys.privateKey, 'privateKey should exist');
    assert(state.keys.publicKey, 'publicKey should exist');

    // Verify that the modulus n has the requested bit length.
    const nBitLength = state.keys.privateKey.n.bitLength();
    assert.strictEqual(
      nBitLength,
      bits,
      `modulus bit length (${nBitLength}) should equal requested bits (${bits})`
    );

    // Basic sanity checks on the key pair.
    const publicFromPrivate = forge.pki.rsa.setPublicKey(
      state.keys.privateKey.n,
      state.keys.privateKey.e
    );
    assert.strictEqual(
      publicFromPrivate.n.toString(),
      state.keys.publicKey.n.toString(),
      'public modulus should match'
    );
    assert.strictEqual(
      publicFromPrivate.e.toString(),
      state.keys.publicKey.e.toString(),
      'public exponent should match'
    );

    done();
  });
});