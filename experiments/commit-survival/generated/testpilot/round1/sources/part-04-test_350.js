let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[9].update', function(done) {
    // Grab the pool we want to test
    const pool = node_forge.random.pools[9];

    // -----------------------------------------------------------------
    // Initialise the pool's internal message‑digest (md) if it hasn't been
    // created yet.  In node‑forge the pool lazily creates its md object,
    // so accessing `pool.md` before the first update can be undefined.
    // -----------------------------------------------------------------
    if (!pool.md) {
      // Most pools use SHA‑256 as the underlying digest.
      pool.md = node_forge.md.sha256.create();
    }

    // Reset internal state to make the test deterministic
    // md holds the message‑digest state used by the pool
    pool.md.messageLength = 0;
    // fullMessageLength is a 64‑bit counter stored as an array of 32‑bit words
    // Initialise it to zero (most pools use a length of 2)
    pool.md.fullMessageLength = [0, 0];

    // Ensure the input buffer is empty
    pool._input = new node_forge.util.ByteBuffer();

    // ---- Test 1: UTF‑8 encoding path ----
    const msgUtf8 = 'abc'; // 3 bytes in UTF‑8
    const mdReturned1 = pool.update(msgUtf8, 'utf8');

    // The update method should return the same md object
    assert.strictEqual(mdReturned1, pool.md, 'update should return the md object');

    // After processing 3 bytes, messageLength should be 3
    assert.strictEqual(pool.md.messageLength, 3, 'messageLength should be 3 after UTF‑8 update');

    // fullMessageLength[1] holds the low 32‑bits, should be 3; high word stays 0
    assert.deepStrictEqual(pool.md.fullMessageLength, [0, 3],
      'fullMessageLength should reflect 3 bytes (low word = 3)');

    // ---- Test 2: No encoding (raw string) ----
    // Reset counters again
    pool.md.messageLength = 0;
    pool.md.fullMessageLength = [0, 0];
    pool._input = new node_forge.util.ByteBuffer();

    const msgRaw = 'test'; // 4 bytes, no encoding conversion
    const mdReturned2 = pool.update(msgRaw); // encoding omitted

    assert.strictEqual(mdReturned2, pool.md, 'update should still return the md object');

    // Verify length accounting
    assert.strictEqual(pool.md.messageLength, 4, 'messageLength should be 4 after raw update');
    assert.deepStrictEqual(pool.md.fullMessageLength, [0, 4],
      'fullMessageLength should reflect 4 bytes (low word = 4)');

    // ---- Test 3: Large message to trigger carry into high word ----
    // Reset again
    pool.md.messageLength = 0;
    pool.md.fullMessageLength = [0, 0];
    pool._input = new node_forge.util.ByteBuffer();

    // Create a message whose length exceeds 2^32 (use a repeated pattern)
    const bigChunk = 'a'.repeat(0x10000000); // 268,435,456 bytes (0x10000000)
    // Update twice to exceed 2^32 (0x20000000 total = 536,870,912 > 2^32)
    pool.update(bigChunk);
    pool.update(bigChunk);

    // Expected total length = 0x20000000 (536,870,912)
    // Low word = 0x20000000, high word = 0 (still < 2^32)
    assert.strictEqual(pool.md.messageLength, 0x20000000,
      'messageLength should equal total bytes processed');
    assert.deepStrictEqual(pool.md.fullMessageLength, [0, 0x20000000],
      'fullMessageLength low word should be 0x20000000, high word 0');

    // Now add another chunk to push low word over 2^32
    const overflowChunk = 'b'.repeat(0x10000000); // another 0x10000000 bytes
    pool.update(overflowChunk);

    // Total now = 0x30000000 (still < 2^32), but we can force overflow by adding a huge chunk
    // For simplicity, directly test the carry logic by adding a length that forces overflow:
    // Reset and simulate a length that will overflow the low word.
    pool.md.messageLength = 0;
    pool.md.fullMessageLength = [0xffffffff, 0xffffffff]; // max 32‑bit values
    pool._input = new node_forge.util.ByteBuffer();

    // Adding 1 byte should cause low word to wrap to 0 and high word to wrap to 0
    pool.update('x');

    assert.strictEqual(pool.md.messageLength, 1, 'messageLength should be 1 after overflow update');
    assert.deepStrictEqual(pool.md.fullMessageLength, [0, 0],
      'fullMessageLength should wrap around to zero after overflow');

    done();
  });
});