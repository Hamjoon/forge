let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.gcm.prototype.pow', function(done) {
    // Create a GCM mode instance (no key/IV => internal H is zero)
    const gcm = new node_forge.cipher.modes.gcm();

    // Helper to compare Uint8Array contents
    const toArray = (buf) => Array.from(buf);

    // 1. pow of the zero block should be zero
    const zero = new Uint8Array(16); // all 0
    const outZero = new Uint8Array(16);
    gcm.pow(zero, outZero);
    assert.deepStrictEqual(toArray(outZero), Array(16).fill(0), 'pow(zero) should be zero');
    // Ensure the input was not modified
    assert.deepStrictEqual(toArray(zero), Array(16).fill(0), 'input zero block must stay unchanged');

    // 2. pow of the one block (0x...01) should be zero as well
    // (because the internal hash subkey H is zero when the GCM instance is not initialized)
    const one = new Uint8Array(16);
    one[15] = 0x01; // least‑significant byte = 1
    const outOne = new Uint8Array(16);
    gcm.pow(one, outOne);
    const expectedZero = Array(16).fill(0);
    assert.deepStrictEqual(toArray(outOne), expectedZero, 'pow(one) should be zero when H is zero');
    // Ensure the input was not modified
    const expectedOne = Array(16).fill(0);
    expectedOne[15] = 0x01;
    assert.deepStrictEqual(toArray(one), expectedOne, 'input one block must stay unchanged');

    // 3. pow should be deterministic – same input yields same output each call
    const pattern = new Uint8Array(16);
    for (let i = 0; i < 16; ++i) {
      pattern[i] = (i * 7 + 3) & 0xff; // arbitrary pattern
    }
    const outA = new Uint8Array(16);
    const outB = new Uint8Array(16);
    gcm.pow(pattern, outA);
    gcm.pow(pattern, outB);
    assert.deepStrictEqual(toArray(outA), toArray(outB), 'pow must be deterministic for the same input');

    done();
  });
});