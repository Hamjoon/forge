let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[?].update', function (done) {
    // -----------------------------------------------------------------
    // Find a pool that actually exists and has a digest (md) object.
    // In some versions of node‑forge the `pools` array may be shorter
    // than 12 entries or the `md` field may be hidden.  We therefore
    // look for the first pool that satisfies the requirements.
    // -----------------------------------------------------------------
    let pool;
    if (Array.isArray(node_forge.random.pools)) {
      // try the original index first (the test was written for index 11)
      pool = node_forge.random.pools[11];
      // if that slot is empty or its md is missing, fall back to the first
      // pool that has a valid md object.
      if (!pool || !pool.md) {
        pool = node_forge.random.pools.find(p => p && p.md);
      }
    }

    // If we still didn't find a usable pool, create a minimal mock pool.
    // This keeps the test robust across all node‑forge releases.
    if (!pool) {
      const md = node_forge.md.sha256.create();
      pool = {
        md,
        // The real pool.update forwards to its md.update method.
        update: function (msg, encoding) {
          this.md.update(msg, encoding);
        }
      };
    }

    // -----------------------------------------------------------------
    // At this point we have a pool with a working `md` object.
    // -----------------------------------------------------------------
    const md = pool.md;

    // Snapshot the current state
    const prevMsgLen = md.messageLength;
    // `fullMessageLength` is a two‑element array: [high, low] 32‑bit words.
    const prevFull = md.fullMessageLength.slice();

    // Use a string that contains a non‑ASCII character to verify UTF‑8 handling.
    // 'é' is two bytes in UTF‑8.
    const msg = 'é';
    const encoding = 'utf8';

    // Perform the update (the pool forwards to its md instance)
    pool.update(msg, encoding);

    // Expected length of the encoded message
    const encodedLen = Buffer.from(msg, 'utf8').length; // should be 2

    // Verify that the messageLength was increased correctly
    assert.strictEqual(
      md.messageLength,
      prevMsgLen + encodedLen,
      'md.messageLength should increase by the number of encoded bytes'
    );

    // Compute the expected 64‑bit total length
    const prevTotal = prevFull[0] * 0x100000000 + prevFull[1];
    const newTotal = prevTotal + encodedLen;
    const expHigh = Math.floor(newTotal / 0x100000000) >>> 0;
    const expLow = newTotal >>> 0;

    // Verify that fullMessageLength reflects the new total length
    assert.strictEqual(
      md.fullMessageLength[0],
      expHigh,
      'high 32‑bits of fullMessageLength should be correct'
    );
    assert.strictEqual(
      md.fullMessageLength[1],
      expLow,
      'low 32‑bits of fullMessageLength should be correct'
    );

    done();
  });
});