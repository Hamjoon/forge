let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[1].update', function(done) {
    // Grab the second entropy pool
    const pool = node_forge.random.pools[1];

    // Reset internal state to make the test deterministic
    pool.md.messageLength = 0;
    pool.md.fullMessageLength = [0, 0];
    // Re‑create a fresh input buffer
    pool._input = node_forge.util.createBuffer();

    // First update – raw bytes, no encoding
    pool.update('abc');
    // After adding 3 bytes, messageLength should be 3 and fullMessageLength[1] = 3
    assert.strictEqual(pool.md.messageLength, 3, 'messageLength after first update');
    assert.deepStrictEqual(pool.md.fullMessageLength, [0, 3],
      'fullMessageLength after first update');

    // Second update – UTF‑8 string containing a multi‑byte character
    // 'é' (U+00E9) is encoded as two UTF‑8 bytes: 0xC3 0xA9
    pool.update('é', 'utf8');
    // Total bytes now: 3 (previous) + 2 = 5
    assert.strictEqual(pool.md.messageLength, 5, 'messageLength after UTF‑8 update');
    assert.deepStrictEqual(pool.md.fullMessageLength, [0, 5],
      'fullMessageLength after UTF‑8 update');

    // The update method returns the md object; ensure it matches the pool's md
    const returnedMd = pool.update('test');
    assert.strictEqual(returnedMd, pool.md, 'update should return the md object');

    done();
  });
});