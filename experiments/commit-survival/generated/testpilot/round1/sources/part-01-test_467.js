let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.collectInt', function(done) {
    // Helper to run collectInt while temporarily hijacking
    // node_forge.random.collect so we can record the emitted bytes.
    function runCollectInt(i, n) {
      let collected = '';

      // Save the original collector.
      const originalCollect = node_forge.random.collect;

      // Replace it with a simple collector that appends the bytes
      // (as a string) to our local variable.
      node_forge.random.collect = function(bytes) {
        collected += bytes;
      };

      try {
        // Call the original collectInt – it will use our patched
        // `collect` implementation.
        node_forge.random.collectInt(i, n);
      } finally {
        // Restore the original collector so we don't affect other tests.
        node_forge.random.collect = originalCollect;
      }

      return collected;
    }

    // Test case 1: 32‑bit integer, full 4 bytes (little‑endian order)
    const i1 = 0x12345678;
    const n1 = 32;
    const expected1 = String.fromCharCode(0x78) + // i >> 0
                      String.fromCharCode(0x56) + // i >> 8
                      String.fromCharCode(0x34) + // i >> 16
                      String.fromCharCode(0x12);  // i >> 24
    const result1 = runCollectInt(i1, n1);
    assert.strictEqual(
      result1,
      expected1,
      'collectInt should produce correct little‑endian byte string for 32‑bit integer'
    );

    // Test case 2: 12‑bit integer, should collect only the lowest 2 bytes (since loop steps by 8)
    const i2 = 0xABC; // binary: 1010 1011 1100
    const n2 = 12;
    const expected2 = String.fromCharCode(0xBC) + // i >> 0 (0xBC)
                      String.fromCharCode(0x0A);  // i >> 8 (0x0A, high nibble)
    const result2 = runCollectInt(i2, n2);
    assert.strictEqual(
      result2,
      expected2,
      'collectInt should correctly handle non‑multiple‑of‑8 bit lengths'
    );

    // Test case 3: Zero length should collect nothing
    const result3 = runCollectInt(0xFFFFFFFF, 0);
    assert.strictEqual(
      result3,
      '',
      'collectInt with n = 0 should collect an empty string'
    );

    done();
  });
});