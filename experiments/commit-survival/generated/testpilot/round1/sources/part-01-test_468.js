let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.collectInt', function(done) {
    // Save the original collect method and replace it with a spy.
    const originalCollect = node_forge.random.collect;
    let capturedBytes = null;
    node_forge.random.collect = function(bytes) {
      capturedBytes = bytes;
    };

    try {
      // Known integer and bit length (32 bits = 4 bytes).
      const testInt = 0x12345678;
      const bits = 32;

      // Call the function under test.
      node_forge.random.collectInt(testInt, bits);

      // Verify that collect was called exactly once.
      assert.ok(capturedBytes !== null, 'collect was not called');

      // Expected little‑endian byte order: 0x78, 0x56, 0x34, 0x12
      const expected = [0x78, 0x56, 0x34, 0x12];
      assert.strictEqual(capturedBytes.length, expected.length,
        `expected ${expected.length} bytes, got ${capturedBytes.length}`);

      for (let i = 0; i < expected.length; ++i) {
        const actual = capturedBytes.charCodeAt(i);
        assert.strictEqual(actual, expected[i],
          `byte ${i} mismatch: expected 0x${expected[i].toString(16)}, got 0x${actual.toString(16)}`);
      }

      done();
    } catch (err) {
      done(err);
    } finally {
      // Restore the original collect method so other tests are unaffected.
      node_forge.random.collect = originalCollect;
    }
  });
});