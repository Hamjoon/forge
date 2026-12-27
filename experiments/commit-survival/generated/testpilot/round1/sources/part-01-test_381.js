let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[16].update', function(done) {
    // Grab the 16‑byte entropy pool
    const pool = node_forge.random.pools[16];

    // Reset the internal MD state so the test is deterministic
    pool.md.messageLength = 0;
    pool.md.fullMessageLength = [0, 0];
    // Reset the input buffer used by the pool
    pool._input = node_forge.util.createBuffer();

    // First update – use UTF‑8 encoding
    const mdAfterFirst = pool.update('abc', 'utf8');

    // The method should return the MD object itself
    assert.strictEqual(mdAfterFirst, pool.md);
    // 'abc' is three UTF‑8 bytes, so the length counters must reflect that
    assert.strictEqual(mdAfterFirst.messageLength, 3);
    assert.deepStrictEqual(mdAfterFirst.fullMessageLength, [0, 3]);

    // Second update – no encoding argument (raw string bytes)
    const mdAfterSecond = pool.update('de');

    // Total bytes processed should now be 5 (3 + 2)
    assert.strictEqual(mdAfterSecond.messageLength, 5);
    assert.deepStrictEqual(mdAfterSecond.fullMessageLength, [0, 5]);

    done();
  });
});