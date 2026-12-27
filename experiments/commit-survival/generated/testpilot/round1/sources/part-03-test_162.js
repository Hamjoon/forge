let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.gcm.prototype.generateHashTable', function(done) {
    // Create a fresh GCM mode instance
    const GCM = node_forge.cipher.modes.gcm;
    const gcm = new GCM();

    // Stub out multiply and generateSubHashTable so we can predict the output
    gcm.multiply = function(a, b) {
      // ignore the second argument and just return the first (the tmp array)
      return a;
    };
    gcm.generateSubHashTable = function(val, bits) {
      // simply return the value we passed in
      return val;
    };

    // Test parameters
    const h = [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00];
    const bits = 8; // typical value for GCM

    // Call the method under test
    const result = gcm.generateHashTable(h, bits);

    // Compute the expected result manually
    const multiplier = 8 / bits;          // =1
    const perInt = 4 * multiplier;        // =4
    const size = 16 * multiplier;         // =16
    const expected = new Array(size);
    for (let i = 0; i < size; ++i) {
      const tmp = [0, 0, 0, 0];
      const idx = (i / perInt) | 0;
      const shft = ((perInt - 1 - (i % perInt)) * bits);
      tmp[idx] = (1 << (bits - 1)) << shft; // (1 << 7) << shft
      expected[i] = tmp; // because our stubs return the tmp array directly
    }

    // Verify length and deep equality of each entry
    assert.strictEqual(result.length, expected.length, 'Result length should match expected length');
    for (let i = 0; i < expected.length; ++i) {
      assert.deepStrictEqual(result[i], expected[i], `Entry ${i} should match expected tmp array`);
    }

    done();
  });
});