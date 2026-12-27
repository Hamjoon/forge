let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // <-- use a single namespace for clarity

describe('test node_forge', function () {
  it('test node_forge.random.pools[2].update', function (done) {
    // Grab the third entropy pool
    const pool = forge.random.pools[2];

    // -----------------------------------------------------------------
    // Initialise / reset the pool's internal message‑digest (md) object.
    // In the current forge implementation a pool may not have an `md`
    // instance until it is first used, so we create one explicitly.
    // -----------------------------------------------------------------
    if (!pool.md) {
      // SHA‑256 is the digest used by the entropy pools.
      pool.md = forge.md.sha256.create();
    } else {
      // If an md already exists, reset it to a clean state.
      pool.md.start();               // clears messageLength & fullMessageLength
    }

    // Reset the input buffer that accumulates raw bytes.
    pool._input = forge.util.createBuffer();

    // Helper to read the 64‑bit length stored in the md object.
    const getTotalLength = () => {
      // fullMessageLength[0] = high 32‑bits, fullMessageLength[1] = low 32‑bits
      return pool.md.fullMessageLength[1] +
        (pool.md.fullMessageLength[0] * 0x100000000);
    };

    // --------------------------------------------------------------
    // 1. Update with a simple ASCII string using UTF‑8 encoding.
    // --------------------------------------------------------------
    pool.update('abc', 'utf8');
    assert.strictEqual(pool.md.messageLength, 3,
      'messageLength should be 3 after "abc"');
    assert.strictEqual(getTotalLength(), 3,
      'fullMessageLength should reflect 3 bytes');

    // --------------------------------------------------------------
    // 2. Update with a non‑ASCII character (é) using UTF‑8 encoding.
    //    In UTF‑8, "é" occupies two bytes: 0xC3 0xA9.
    // --------------------------------------------------------------
    pool.update('é', 'utf8');
    // messageLength counts raw bytes, not characters.
    assert.strictEqual(pool.md.messageLength, 5,
      'messageLength should be 5 after adding "é"');
    assert.strictEqual(getTotalLength(), 5,
      'fullMessageLength should reflect 5 bytes');

    // --------------------------------------------------------------
    // 3. Update with a raw binary string (no encoding conversion).
    // --------------------------------------------------------------
    const binaryStr = '\x01\x02\x03\x04';
    pool.update(binaryStr);
    assert.strictEqual(pool.md.messageLength, 9,
      'messageLength should be 9 after binary input');
    assert.strictEqual(getTotalLength(), 9,
      'fullMessageLength should reflect 9 bytes');

    // --------------------------------------------------------------
    // Verify that the internal input buffer contains the concatenated bytes.
    // --------------------------------------------------------------
    const expectedBytes =
      forge.util.encodeUtf8('abc') +   // "abc" → 3 bytes
      forge.util.encodeUtf8('é') +    // "é"   → 2 bytes
      binaryStr;                      // 4 raw bytes

    const actualBytes = pool._input.getBytes();
    assert.strictEqual(actualBytes, expectedBytes,
      'Input buffer should contain all concatenated bytes');

    done();
  });
});