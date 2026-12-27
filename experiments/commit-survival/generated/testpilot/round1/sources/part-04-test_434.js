let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // <-- use the canonical name

describe('test node_forge', function () {
  it('test node-forge.random.pools[25].update', function (done) {
    // Grab the 26th random pool (index 25)
    const pool = forge.random.pools[25];

    // -----------------------------------------------------------------
    // The pool may not have a digest (md) object created yet.  Initialise it
    // if necessary so we can manipulate its internal state.
    // -----------------------------------------------------------------
    if (!pool.md) {
      // forge.md.sha256.create() returns a fresh SHA‑256 message‑digest object.
      pool.md = forge.md.sha256.create();
    }

    // Reset the internal message‑digest state so the test is deterministic.
    // `start()` clears the digest and sets the length counters to zero.
    pool.md.start();

    // For extra safety (in case the implementation changes) we also set the
    // counters explicitly – this mirrors the internal layout used by
    // forge.md.sha256.
    pool.md.messageLength = 0;
    pool.md.fullMessageLength = [0, 0]; // 64‑bit length: high, low

    // -----------------------------------------------------------------
    // 1️⃣ Update with a simple ASCII string (no encoding conversion)
    // -----------------------------------------------------------------
    const mdAfterFirst = pool.update('a'); // length = 1 byte
    assert.strictEqual(
      mdAfterFirst.messageLength,
      1,
      'messageLength should be 1 after first update'
    );
    assert.deepStrictEqual(
      mdAfterFirst.fullMessageLength,
      [0, 1],
      'fullMessageLength should represent 1 byte (high=0, low=1)'
    );

    // -----------------------------------------------------------------
    // 2️⃣ Update with a non‑ASCII character using UTF‑8 encoding.
    // -----------------------------------------------------------------
    // The character "é" (U+00E9) is 2 bytes in UTF‑8.
    const mdAfterSecond = pool.update('é', 'utf8');
    // Expected total length = 1 (previous) + 2 = 3 bytes
    assert.strictEqual(
      mdAfterSecond.messageLength,
      3,
      'messageLength should be 3 after adding a 2‑byte UTF‑8 character'
    );
    // fullMessageLength should still be [0, 3] because the total still fits in low 32‑bits.
    assert.deepStrictEqual(
      mdAfterSecond.fullMessageLength,
      [0, 3],
      'fullMessageLength should represent 3 bytes (high=0, low=3)'
    );

    // -----------------------------------------------------------------
    // 3️⃣ Verify that the returned object is indeed the md object stored in the pool.
    // -----------------------------------------------------------------
    assert.strictEqual(
      mdAfterSecond,
      pool.md,
      "update should return the pool's md object"
    );

    // -----------------------------------------------------------------
    // 4️⃣ Ensure that calling update with an empty string does not change the length.
    // -----------------------------------------------------------------
    const mdAfterEmpty = pool.update('', undefined);
    assert.strictEqual(
      mdAfterEmpty.messageLength,
      3,
      'messageLength should stay 3 after updating with an empty string'
    );

    done();
  });
});