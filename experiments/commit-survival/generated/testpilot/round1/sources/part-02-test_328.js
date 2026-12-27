let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[3].update', function(done) {
    // Grab the 4th random pool (index 3)
    const pool = forge.random.pools[3];
    assert(pool, 'Random pool at index 3 should exist');

    // -----------------------------------------------------------------
    // The internal `md` (message‑digest) and `_input` (ByteBuffer) objects
    // are not guaranteed to be initialised in every environment, so we
    // create them if they are missing.  This mirrors the internal
    // implementation used by node‑forge.
    // -----------------------------------------------------------------
    if (!pool.md) {
      // Use SHA‑256 as the default digest for the random pools
      pool.md = forge.md.sha256.create();
    }
    if (!pool._input) {
      pool._input = new forge.util.ByteBuffer();
    }

    // ----- Test 1: simple ASCII string with explicit utf8 encoding -----
    const initialMsgLen = pool.md.messageLength;
    const initialInputLen = pool._input.length();

    const ret = pool.update('test', 'utf8');

    // The function should return the pool's md object
    assert.strictEqual(ret, pool.md, 'update should return the md object');

    // 'test' is 4 bytes; messageLength and input buffer should reflect that
    assert.strictEqual(
      pool.md.messageLength,
      initialMsgLen + 4,
      'md.messageLength should increase by 4 after updating with "test"'
    );
    assert.strictEqual(
      pool._input.length(),
      initialInputLen + 4,
      'input buffer length should increase by 4 after updating with "test"'
    );

    // ----- Test 2: Unicode character with utf8 encoding -----
    const unicodeChar = 'é'; // U+00E9, UTF‑8 encoded as two bytes: 0xC3 0xA9
    const beforeMsgLen2 = pool.md.messageLength;
    const beforeInputLen2 = pool._input.length();

    pool.update(unicodeChar, 'utf8');

    // After UTF‑8 encoding, the character contributes 2 bytes
    assert.strictEqual(
      pool.md.messageLength,
      beforeMsgLen2 + 2,
      'md.messageLength should increase by 2 for a UTF‑8 encoded "é"'
    );
    assert.strictEqual(
      pool._input.length(),
      beforeInputLen2 + 2,
      'input buffer length should increase by 2 for a UTF‑8 encoded "é"'
    );

    done();
  });
});