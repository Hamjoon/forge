let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[18].update', function(done) {
    // Grab the 19th pool (index 18)
    const pool = node_forge.random.pools[18];
    // Sanity check that the pool and its internals exist
    assert(pool, 'Pool should exist');
    assert(pool.md, 'Pool should have an md object');
    assert(pool._input, 'Pool should have an input buffer');

    // Record initial state
    const initialMsgLen = pool.md.messageLength;
    const initialFullMsgLen = pool.md.fullMessageLength.slice(); // copy

    // Define a test message
    const msg = 'forge-test';
    const msgBytes = node_forge.util.encodeUtf8(msg); // same as what update will do for utf8
    const expectedLen = msgBytes.length; // number of bytes added

    // Call update with utf8 encoding
    const ret = pool.update(msg, 'utf8');

    // The function should return the md object
    assert.strictEqual(ret, pool.md, 'update should return the md object');

    // Verify that messageLength increased correctly
    assert.strictEqual(pool.md.messageLength, initialMsgLen + expectedLen,
      'messageLength should increase by the number of bytes added');

    // Verify that fullMessageLength was updated (simple sanity check)
    // It should still be an array of numbers and the total length should be >= previous
    assert(Array.isArray(pool.md.fullMessageLength), 'fullMessageLength should be an array');
    assert(pool.md.fullMessageLength.length >= initialFullMsgLen.length,
      'fullMessageLength array length should not shrink');
    // Ensure each element is a non‑negative integer
    pool.md.fullMessageLength.forEach((v, i) => {
      assert(Number.isInteger(v) && v >= 0,
        `fullMessageLength[${i}] should be a non‑negative integer`);
    });

    // Call update again with a different message (no encoding conversion)
    const secondMsg = '12345';
    const secondLen = secondMsg.length; // ascii, same as bytes length
    const beforeSecond = pool.md.messageLength;
    pool.update(secondMsg); // encoding undefined, should skip utf8 conversion
    assert.strictEqual(pool.md.messageLength, beforeSecond + secondLen,
      'Second update should increase messageLength by raw string length');

    // Ensure that the input buffer was compacted when it grows beyond 2K.
    // To trigger compaction, we feed a large amount of data.
    const largeMsg = 'a'.repeat(3000);
    const beforeCompactLength = pool._input.length();
    pool.update(largeMsg);
    // After processing, if the buffer was larger than 2048, it should be compacted.
    // The compacted buffer length should be <= 2048 (or zero if emptied).
    const afterCompactLength = pool._input.length();
    assert(
      afterCompactLength <= 2048,
      `Input buffer should be compacted to <= 2048 bytes (was ${afterCompactLength})`
    );

    done();
  });
});