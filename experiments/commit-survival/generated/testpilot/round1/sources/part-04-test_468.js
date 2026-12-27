let mocha = require('mocha');
let assert = require('assert');
// Load the internal random implementation directly – it exposes the
// `_ctx` object that the public API does not.
let random = require('node-forge/lib/random');

describe('test node_forge', function() {
  it('test node-forge.random.collect', function(done) {
    // Access the internal random context
    const ctx = random._ctx;
    // Preserve original pools to restore after test
    const originalPools = ctx.pools;
    const originalPoolIdx = ctx.pool;

    // Create mock pools that record the bytes passed to update()
    const mockPools = Array.from({ length: 32 }, () => {
      return {
        updates: [],
        update: function (b) {
          this.updates.push(b);
        }
      };
    });

    // Replace the real pools with mocks and reset the pool index
    ctx.pools = mockPools;
    ctx.pool = 0;

    // Input bytes (as a string) to feed into collect()
    const input = 'ABCD';
    random.collect(input);

    // Verify that each byte was sent to the correct pool in round‑robin order
    for (let i = 0; i < input.length; ++i) {
      assert.deepStrictEqual(
        mockPools[i].updates,
        [input.charAt(i)],
        `Pool ${i} should have received byte '${input.charAt(i)}'`
      );
    }

    // All other pools should have received no data
    for (let i = input.length; i < mockPools.length; ++i) {
      assert.deepStrictEqual(
        mockPools[i].updates,
        [],
        `Pool ${i} should have received no bytes`
      );
    }

    // The pool index should have advanced by the number of bytes (mod 32)
    assert.strictEqual(ctx.pool, input.length % 32, 'Pool index should be advanced correctly');

    // Restore original state
    ctx.pools = originalPools;
    ctx.pool = originalPoolIdx;

    done();
  });
});