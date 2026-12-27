let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[2].update', function(done) {
    // Grab the third entropy pool
    const pool = node_forge.random.pools[2];

    // Reset internal state to a known baseline
    // md holds the message digest state
    pool.md.messageLength = 0;
    // fullMessageLength is a 2‑element array tracking 64‑bit length
    pool.md.fullMessageLength = [0, 0];
    // Reset the input buffer
    pool._input = node_forge.util.createBuffer();

    // Helper to get the current total length from the md fields
    const getTotalLength = () => {
      // fullMessageLength[0] holds high 32 bits, [1] low 32 bits
      // For our small test values high bits stay 0
      return pool.md.fullMessageLength[1] + (pool.md.fullMessageLength[0] * 0x100000000);
    };

    // 1. Update with a simple ASCII string using utf8 encoding
    pool.update('abc', 'utf8');
    assert.strictEqual(pool.md.messageLength, 3, 'messageLength should be 3 after "abc"');
    assert.strictEqual(getTotalLength(), 3, 'fullMessageLength should reflect 3 bytes');

    // 2. Update with a non‑ASCII character (é) using utf8 encoding.
    // In UTF‑8, 'é' is two bytes (0xC3 0xA9)
    pool.update('é', 'utf8');
    // messageLength accumulates raw byte count, not character count
    assert.strictEqual(pool.md.messageLength, 5, 'messageLength should be 5 after adding "é"');
    assert.strictEqual(getTotalLength(), 5, 'fullMessageLength should reflect 5 bytes');

    // 3. Update with a raw binary string (no encoding conversion)
    // Use a string with explicit byte values
    const binaryStr = '\x01\x02\x03\x04';
    pool.update(binaryStr);
    assert.strictEqual(pool.md.messageLength, 9, 'messageLength should be 9 after binary input');
    assert.strictEqual(getTotalLength(), 9, 'fullMessageLength should reflect 9 bytes');

    // Verify that the internal input buffer contains the concatenated bytes
    const expectedBytes = node_forge.util.encodeUtf8('abc') + // 'abc' -> 3 bytes
                          node_forge.util.encodeUtf8('é') +   // 'é' -> 2 bytes
                          binaryStr;                         // 4 bytes
    const actualBytes = pool._input.getBytes();
    assert.strictEqual(actualBytes, expectedBytes, 'Input buffer should contain all concatenated bytes');

    done();
  });
});