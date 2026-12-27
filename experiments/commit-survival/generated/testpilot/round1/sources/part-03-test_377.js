let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[0].update', function(done) {
    // Create a fresh random instance – this guarantees that the internal
    // pools are present and have the expected structure.
    const rng = forge.random.createInstance();

    // Grab the first pool (index 0).  All pools have the same shape.
    const pool = rng.pools[0];

    // Sanity check that the pool and its internals exist
    assert(pool, 'Pool should exist');
    // In recent versions the digest object is stored in `md`.
    // Some older forks used `md5`; we support both.
    const md = pool.md || pool.md5;
    assert(md, 'Pool should have a digest object (md or md5)');
    assert(pool._input, 'Pool should have an input buffer');

    // Record initial state
    const initialMsgLen = md.messageLength;
    const initialFullMsgLen = md.fullMessageLength.slice(); // copy

    // Define a test message
    const msg = 'forge-test';
    const msgBytes = forge.util.encodeUtf8(msg); // same as what update will do for utf8
    const expectedLen = msgBytes.length; // number of bytes added

    // Call update with utf8 encoding
    const ret = pool.update(msg, 'utf8');

    // The function should return the digest object
    assert.strictEqual(ret, md, 'update should return the digest object');

    // Verify that messageLength increased correctly
    assert.strictEqual(md.messageLength, initialMsgLen + expectedLen,
      'messageLength should increase by the number of bytes added');

    // Verify that fullMessageLength was updated (simple sanity check)
    // It should still be an array of numbers and the total length should be >= previous
    assert(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert(md.fullMessageLength.length >= initialFullMsgLen.length,
      'fullMessageLength array length should not shrink');
    // Ensure each element is a non‑negative integer
    md.fullMessageLength.forEach((v, i) => {
      assert(Number.isInteger(v) && v >= 0,
        `fullMessageLength[${i}] should be a non‑negative integer`);
    });

    // Call update again with a different message (no encoding conversion)
    const secondMsg = '12345';
    const secondLen = secondMsg.length; // ascii, same as bytes length
    const beforeSecond = md.messageLength;
    pool.update(secondMsg); // encoding undefined, should skip utf8 conversion
    assert.strictEqual(md.messageLength, beforeSecond + secondLen,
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