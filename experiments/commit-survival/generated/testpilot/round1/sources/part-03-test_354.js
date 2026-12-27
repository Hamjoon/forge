let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[14].update', function(done) {
    // Grab the 15th entropy pool (index 14)
    const pool = node_forge.random.pools[14];

    // Ensure the internal message‑digest (md) object is created.
    // An empty update will initialise `pool.md` without changing state.
    pool.update('', 'utf8');

    // Preserve the original messageLength so we can restore it after the test
    const originalLength = pool.md.messageLength;

    // Helper to restore state after test
    const restore = () => {
      // Guard against the unlikely case that `md` was removed during the test.
      if (pool.md) {
        pool.md.messageLength = originalLength;
      }
    };

    try {
      // 1. Verify that update returns the same md object
      const ret = pool.update('test', 'utf8');
      assert.strictEqual(ret, pool.md, 'update should return the internal md object');

      // 2. Verify that messageLength is increased by the byte length of the input
      const beforeLen = pool.md.messageLength;
      const msg = 'abc123'; // ASCII only, 6 bytes
      pool.update(msg, 'utf8');
      const afterLen = pool.md.messageLength;
      assert.strictEqual(
        afterLen,
        beforeLen + Buffer.byteLength(msg, 'utf8'),
        'messageLength should increase by the number of bytes added'
      );

      // 3. Verify that calling update without specifying encoding treats the input as raw bytes
      const rawBytes = '\x00\xff\x7f'; // 3 raw bytes
      const beforeRaw = pool.md.messageLength;
      pool.update(rawBytes); // no encoding argument
      const afterRaw = pool.md.messageLength;
      assert.strictEqual(
        afterRaw,
        beforeRaw + rawBytes.length,
        'messageLength should increase by raw byte length when no encoding is given'
      );

      // If we reach here, all assertions passed
      done();
    } catch (err) {
      done(err);
    } finally {
      // Clean up: restore original messageLength to avoid polluting other tests
      restore();
    }
  });
});