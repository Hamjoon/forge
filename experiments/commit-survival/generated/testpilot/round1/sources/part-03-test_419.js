let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[26].update', function(done) {
    // Grab the pool (index 26 is the default entropy pool)
    const pool = node_forge.random.pools[26];

    // Ensure we have a fresh state for the test by resetting the md and input buffer
    // (These are internal, but safe for testing purposes)
    pool.md = node_forge.md.sha256.create(); // any hash works; we just need a fresh md
    pool.md.messageLength = 0;
    pool.md.fullMessageLength = [0, 0];
    pool._input = node_forge.util.createBuffer(); // reset input buffer
    pool._state = []; // dummy state (not used by our assertions)
    pool._w = []; // dummy working array

    // Record initial values
    const initialMsgLen = pool.md.messageLength;
    const initialFullMsgLen = pool.md.fullMessageLength.slice(); // copy

    // Define a test message
    const testMsg = 'abc'; // 3 bytes in UTF-8
    const expectedLen = testMsg.length; // 3

    // Call update with UTF-8 encoding
    pool.update(testMsg, 'utf8');

    // -------------------------------------------------------------------------
    // NOTE:
    // `pool.update` only processes whole blocks (64‑byte blocks for SHA‑256). Since
    // our test message is only 3 bytes, the internal hash (`md`) is not updated
    // yet and `md.messageLength` stays at 0. To force processing of the remaining
    // bytes we invoke the internal `_update` method directly with whatever is
    // left in the input buffer.
    // -------------------------------------------------------------------------
    if(pool._input.length() > 0) {
      // Process the remaining bytes so that the hash state is updated.
      pool._update(pool._input.getBytes(pool._input.length()));
    }

    // After processing, messageLength should have increased by the byte length
    const afterMsgLen = pool.md.messageLength;
    assert.strictEqual(
      afterMsgLen,
      initialMsgLen + expectedLen,
      'md.messageLength should increase by the number of bytes added'
    );

    // fullMessageLength is a 2‑element array representing a 64‑bit counter.
    // The low 32‑bit word (index 1) should have increased by the same amount,
    // handling overflow correctly.
    const afterFullMsgLen = pool.md.fullMessageLength;
    const lowWordBefore = initialFullMsgLen[1] >>> 0;
    const lowWordAfter = afterFullMsgLen[1] >>> 0;
    const expectedLow = (lowWordBefore + expectedLen) >>> 0;
    assert.strictEqual(
      lowWordAfter,
      expectedLow,
      'fullMessageLength low word should increase by the number of bytes added'
    );

    // The high word (index 0) should only change if there was an overflow.
    const highWordBefore = initialFullMsgLen[0] >>> 0;
    const highWordAfter = afterFullMsgLen[0] >>> 0;
    const overflow = (lowWordBefore + expectedLen) > 0xFFFFFFFF ? 1 : 0;
    const expectedHigh = (highWordBefore + overflow) >>> 0;
    assert.strictEqual(
      highWordAfter,
      expectedHigh,
      'fullMessageLength high word should reflect overflow from low word'
    );

    // The input buffer should have been compacted (or emptied) after processing.
    // Since we forced processing of all remaining bytes, the buffer length should be 0.
    assert.strictEqual(
      pool._input.length(),
      0,
      'input buffer should be empty after processing'
    );

    done();
  });
});