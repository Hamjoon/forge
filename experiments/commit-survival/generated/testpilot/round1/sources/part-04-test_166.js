let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.gcm.prototype.pow', function(done) {
    // Create a minimal GCM object with the required _R constant
    const gcm = Object.create(node_forge.cipher.modes.gcm.prototype);
    // The reduction constant used by GCM (as defined in the library)
    gcm._R = 0xe1000000;

    // Helper to run pow and return a copy of the output array as **unsigned** 32‑bit values
    function runPow(x) {
      const out = new Array(4);
      gcm.pow(x, out);
      // Convert each element to an unsigned 32‑bit integer (>>>0) so that
      // negative signed representations become the expected positive numbers.
      return out.map(v => v >>> 0);
    }

    // -------------------------------------------------
    // Test case 1: LSB of x[3] is 0 (no XOR with R)
    // -------------------------------------------------
    const x1 = [
      0x12345678, // x[0]
      0x9abcdef0, // x[1]
      0x0fedcba9, // x[2] (LSB = 1, will affect carry into x[3])
      0x87654320  // x[3] (LSB = 0)
    ];
    const expected1 = [
      // out[0] = x[0] >>> 1
      0x091a2b3c,
      // out[1] = (x[1] >>> 1) | ((x[0] & 1) << 31)
      // x[0] LSB = 0, so just shift
      0x4d5e6f78,
      // out[2] = (x[2] >>> 1) | ((x[1] & 1) << 31)
      // x[1] LSB = 0, so just shift
      0x07f6e5d4,
      // out[3] = (x[3] >>> 1) | ((x[2] & 1) << 31)
      // x[2] LSB = 1, so carry 0x80000000
      0xc3b2a190
    ];
    const result1 = runPow(x1);
    assert.deepStrictEqual(result1, expected1, 'pow should correctly shift when LSB is 0');

    // -------------------------------------------------
    // Test case 2: LSB of x[3] is 1 (XOR with R)
    // -------------------------------------------------
    const x2 = [
      0xffffffff,
      0xffffffff,
      0xffffffff,
      0xffffffff // LSB = 1
    ];
    const expected2 = [
      // out[0] = (x[0] >>> 1) ^ R
      // x[0] >>> 1 = 0x7fffffff, XOR with 0xe1000000 => 0x9effffff
      0x9effffff,
      // out[1] = (x[1] >>> 1) | ((x[0] & 1) << 31)
      // x[0] LSB = 1, so carry 0x80000000, shift gives 0x7fffffff => 0xffffffff
      0xffffffff,
      // out[2] = (x[2] >>> 1) | ((x[1] & 1) << 31) => also 0xffffffff
      0xffffffff,
      // out[3] = (x[3] >>> 1) | ((x[2] & 1) << 31) => also 0xffffffff
      0xffffffff
    ];
    const result2 = runPow(x2);
    assert.deepStrictEqual(result2, expected2, 'pow should shift and XOR with R when LSB is 1');

    done();
  });
});