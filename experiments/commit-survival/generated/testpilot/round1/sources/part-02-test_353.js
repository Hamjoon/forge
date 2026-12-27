/* eslint-env mocha */
const forge = require('node-forge');
const assert = require('assert');

describe('test node_forge', function () {
  it('test node-forge.random.pools[8].digest', function () {
    // -----------------------------------------------------------------
    // 1. Create a fresh random instance – this gives us a clean set of
    //    entropy pools (each pool is a forge.util.ByteStringBuffer).
    // -----------------------------------------------------------------
    const rng = forge.random.createInstance();

    // -----------------------------------------------------------------
    // 2. The pool objects exposed by `rng.pools` are *ByteStringBuffers*.
    //    They do not have an `addEntropy` method any more.  To feed data
    //    into a specific pool we can write the raw bytes directly with
    //    `putBytes`.  Afterwards the pool can be digested with its
    //    `digest()` method (which returns a ByteStringBuffer containing the
    //    SHA‑256 hash of the pool’s contents).
    // -----------------------------------------------------------------
    const data = 'The quick brown fox jumps over the lazy dog';
    const pool = rng.pools[8];          // pick pool #8 as the test target
    pool.putBytes(data);                // inject the test data into the pool

    // -----------------------------------------------------------------
    // 3. Compute the digest produced by the pool.
    // -----------------------------------------------------------------
    const poolDigestHex = forge.util.bytesToHex(pool.digest().bytes());

    // -----------------------------------------------------------------
    // 4. Compute the expected SHA‑256 digest of the same data using the
    //    high‑level SHA‑256 API that forge provides.
    // -----------------------------------------------------------------
    const sha256 = forge.sha256.create();
    sha256.update(data);
    const expectedHex = forge.util.bytesToHex(sha256.digest().bytes());

    // -----------------------------------------------------------------
    // 5. Verify that the two digests are identical.
    // -----------------------------------------------------------------
    assert.strictEqual(poolDigestHex, expectedHex);
  });
});