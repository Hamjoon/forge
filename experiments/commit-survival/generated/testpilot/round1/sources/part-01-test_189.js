let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.rsa.createKeyPairGenerationState', function (done) {
    // 1. Default generation state (bits omitted, e omitted)
    const defaultState = node_forge.pki.rsa.createKeyPairGenerationState();
    assert.strictEqual(defaultState.bits, 2048, 'default bits should be 2048');
    assert.strictEqual(defaultState.eInt, 65537, 'default exponent should be 65537');
    assert.strictEqual(defaultState.algorithm, 'PRIMEINC', 'default algorithm should be PRIMEINC');
    assert.strictEqual(defaultState.state, 0);
    // e should be a BigInteger representing 65537
    assert.strictEqual(defaultState.e.toString(), '65537');

    // 2. Bits supplied as a string and custom exponent
    const strBitsState = node_forge.pki.rsa.createKeyPairGenerationState('1024', 0x10001);
    assert.strictEqual(strBitsState.bits, 1024, 'bits string should be parsed to number');
    assert.strictEqual(strBitsState.eInt, 0x10001);
    assert.strictEqual(strBitsState.e.toString(), (0x10001).toString());

    // 3. Custom deterministic PRNG via options
    const deterministicPrng = {
      // always returns a string of 0xAA bytes
      getBytesSync: function (len) {
        return String.fromCharCode(0xAA).repeat(len);
      }
    };
    const customState = node_forge.pki.rsa.createKeyPairGenerationState(512, 3, {
      prng: deterministicPrng,
      algorithm: 'PRIMEINC'
    });
    // Verify that the custom rng is used
    const buf = new Uint8Array(8);
    customState.rng.nextBytes(buf);
    for (let i = 0; i < buf.length; ++i) {
      assert.strictEqual(buf[i], 0xAA, 'rng should fill buffer with 0xAA');
    }
    // Verify other fields are set correctly
    assert.strictEqual(customState.bits, 512);
    assert.strictEqual(customState.eInt, 3);
    assert.strictEqual(customState.e.toString(), '3');

    // 4. Invalid algorithm should throw
    assert.throws(() => {
      node_forge.pki.rsa.createKeyPairGenerationState(256, 65537, { algorithm: 'UNKNOWN' });
    }, /Invalid key generation algorithm/);

    done();
  });
});