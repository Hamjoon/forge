let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.rsa.createKeyPairGenerationState', function (done) {
    const bits = 512;               // small size for a fast test
    const e = 0x10001;              // common public exponent

    // create the generation state
    const state = forge.pki.rsa.createKeyPairGenerationState(bits, e);

    // Basic sanity checks
    assert.ok(state, 'State object should be returned');
    assert.strictEqual(state.bits, bits, 'State.bits should match the requested bits');

    // `state.e` is a Forge BigInteger, so compare its numeric value
    assert.strictEqual(state.e.intValue(), e, 'State.e should match the requested exponent');

    // The state should contain the scaffolding used by the generator
    assert.ok(state.publicKey, 'State should have a publicKey placeholder');
    assert.ok(state.privateKey, 'State should have a privateKey placeholder');
    assert.ok(Array.isArray(state.primes), 'State.primes should be an array');
    assert.strictEqual(typeof state.step, 'function', 'State should expose a step function');

    done();
  });
});