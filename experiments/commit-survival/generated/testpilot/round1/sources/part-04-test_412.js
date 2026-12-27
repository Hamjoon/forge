let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[21].update', function(done) {
    // Grab the specific random pool
    const pool = node_forge.random.pools[21];

    // Preserve initial state
    const initialMsgLen = pool.md.messageLength;
    const initialFullMsgLen = pool.md.fullMessageLength.slice(); // copy array
    const initialInputLen = pool._input.length();

    // Message to update with
    const msg = 'test'; // 4 bytes in UTF‑8
    const encoding = 'utf8';

    // Perform the update
    const returnedMd = pool.update(msg, encoding);

    // Verify that the returned object is the same md object
    assert.strictEqual(returnedMd, pool.md, 'update should return the md object');

    // Verify that messageLength increased by the byte length of the message
    assert.strictEqual(
      pool.md.messageLength,
      initialMsgLen + msg.length,
      'md.messageLength should increase by the length of the message'
    );

    // Verify that fullMessageLength was updated correctly.
    // The fullMessageLength is a 2‑element array representing a 64‑bit counter.
    // After adding a small value (4) the low word should increase by 4,
    // and the high word should stay the same (no overflow).
    const expectedFull = initialFullMsgLen.slice();
    expectedFull[1] = (expectedFull[1] + msg.length) >>> 0;
    // handle possible carry into the high word
    if (expectedFull[1] >= 0x100000000) {
      expectedFull[1] = expectedFull[1] >>> 0;
      expectedFull[0] = (expectedFull[0] + 1) >>> 0;
    }
    assert.deepStrictEqual(
      pool.md.fullMessageLength,
      expectedFull,
      'md.fullMessageLength should be updated correctly'
    );

    // Verify that the input buffer now contains the new bytes (or has been compacted).
    // After processing, the buffer may be empty, but its length should never be
    // less than the previous length minus the processed bytes. We simply ensure
    // that the buffer length is a non‑negative integer.
    const postInputLen = pool._input.length();
    assert.ok(
      typeof postInputLen === 'number' && postInputLen >= 0,
      'input buffer length should be a non‑negative number'
    );

    // Ensure that calling update without an explicit encoding still works
    const prevMsgLen = pool.md.messageLength;
    pool.update('abc'); // default encoding (no conversion)
    assert.strictEqual(
      pool.md.messageLength,
      prevMsgLen + 3,
      'md.messageLength should increase correctly without explicit encoding'
    );

    done();
  });
});