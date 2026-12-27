let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[1].update', function (done) {
    // Grab the second entropy pool
    const pool = node_forge.random.pools[1];

    // In recent versions of node‑forge the digest object is stored in
    // the private property `_md`.  Fall back to `md` for older releases.
    const md = pool._md || pool.md;

    // Reset internal state to make the test deterministic.
    // `md.start()` re‑initialises the digest, which also zeroes the
    // message length counters.
    md.start();

    // Re‑create a fresh input buffer (the pool keeps its own buffer in
    // the private `_input` property).
    pool._input = node_forge.util.createBuffer();

    // First update – raw bytes, no encoding
    pool.update('abc');
    // After adding 3 bytes, messageLength should be 3 and fullMessageLength[1] = 3
    assert.strictEqual(md.messageLength, 3, 'messageLength after first update');
    assert.deepStrictEqual(md.fullMessageLength, [0, 3],
      'fullMessageLength after first update');

    // Second update – UTF‑8 string containing a multi‑byte character
    // 'é' (U+00E9) is encoded as two UTF‑8 bytes: 0xC3 0xA9
    pool.update('é', 'utf8');
    // Total bytes now: 3 (previous) + 2 = 5
    assert.strictEqual(md.messageLength, 5, 'messageLength after UTF‑8 update');
    assert.deepStrictEqual(md.fullMessageLength, [0, 5],
      'fullMessageLength after UTF‑8 update');

    // The update method returns the pool itself (not the md object);
    // verify that behaviour.
    const returned = pool.update('test');
    assert.strictEqual(returned, pool, 'update should return the pool object');

    done();
  });
});