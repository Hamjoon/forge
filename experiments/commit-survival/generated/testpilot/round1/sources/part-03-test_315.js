let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[6].update', function (done) {
    // Grab the entropy pool (index 6 is the default pool used by node‑forge)
    const pool = node_forge.random.pools[6];
    assert(pool, 'Pool should exist');

    // -----------------------------------------------------------------
    // The pool’s internal MD object (`pool.md`) is created lazily the first
    // time `pool.update()` is called.  In a fresh process it will be undefined,
    // which caused the original test to throw “Cannot read properties of
    // undefined (reading 'messageLength')”.  We force its creation here.
    // -----------------------------------------------------------------
    if (!pool.md) {
      // An empty update will initialise `pool.md` without affecting the test.
      pool.update('');
    }

    // Preserve the initial state so the test can be run repeatedly
    const initialMessageLength = pool.md.messageLength || 0;
    const initialFullMessageLength = Array.isArray(pool.md.fullMessageLength)
      ? pool.md.fullMessageLength.slice()
      : [0, 0];

    // ---- First update (utf8 encoding) ----
    const result1 = pool.update('abcd', 'utf8');
    // The method should return the internal md object
    assert.strictEqual(result1, pool.md, 'update should return the md object');
    // 'abcd' is 4 bytes in UTF‑8, so the messageLength should increase by 4
    assert.strictEqual(
      pool.md.messageLength,
      initialMessageLength + 4,
      'messageLength should increase by 4 after first update'
    );

    // ---- Second update (no encoding argument) ----
    const result2 = pool.update('12345'); // raw bytes, length = 5
    assert.strictEqual(result2, pool.md, 'update should still return the md object');
    // Total length should now be previous + 5
    const expectedTotal = initialMessageLength + 4 + 5;
    assert.strictEqual(
      pool.md.messageLength,
      expectedTotal,
      'messageLength should accumulate after second update'
    );

    // ---- Verify fullMessageLength bookkeeping ----
    // fullMessageLength is a two‑element array: [highWord, lowWord]
    const highWord = pool.md.fullMessageLength[0];
    const lowWord = pool.md.fullMessageLength[1];
    // For the small total we are using, highWord must be 0
    assert.strictEqual(highWord, 0, 'high word should be zero for small total length');
    // lowWord should equal the total length modulo 2^32
    assert.strictEqual(
      lowWord,
      expectedTotal >>> 0,
      'low word should match total length low 32 bits'
    );

    // Clean up: restore the original state so other tests are not affected
    pool.md.messageLength = initialMessageLength;
    pool.md.fullMessageLength = initialFullMessageLength;

    done();
  });
});