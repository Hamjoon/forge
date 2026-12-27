let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[0].update', function(done) {
    // Grab a valid pool (use the first one – the pool array may be shorter than 30)
    const pool = node_forge.random.pools[0];
    if (!pool) {
      return done(new Error('No random pool found – node-forge version may have changed.'));
    }

    // Record the initial state (these values may be non‑zero if other tests ran before)
    const startMsgLen = pool.md.messageLength;
    const startFull = pool.md.fullMessageLength.slice(); // copy [high, low]
    const startInputLen = pool._input.length();

    // Perform the update with a known UTF‑8 string
    const ret = pool.update('abc', 'utf8');

    // The method should return the md object itself
    assert.strictEqual(ret, pool.md, 'update should return the md object');

    // The message length should have increased by the byte length of the string (3)
    assert.strictEqual(pool.md.messageLength, startMsgLen + 3,
      'md.messageLength should increase by 3');

    // fullMessageLength is a two‑word (high, low) 64‑bit counter.
    // Compute the expected low word and any carry into the high word.
    const lowSum = (startFull[1] + 3) >>> 0;
    const carry = ((startFull[1] + 3) > 0xFFFFFFFF) ? 1 : 0;
    const highSum = (startFull[0] + carry) >>> 0;

    assert.strictEqual(pool.md.fullMessageLength[1], lowSum,
      'low 32‑bit word of fullMessageLength should increase by 3');
    assert.strictEqual(pool.md.fullMessageLength[0], highSum,
      'high 32‑bit word of fullMessageLength should reflect any overflow');

    // The internal input buffer should have grown by exactly 3 bytes
    assert.strictEqual(pool._input.length(), startInputLen + 3,
      'input buffer length should increase by 3');

    done();
  });
});