let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[26].update', function(done) {
    // Grab the 27th entropy pool (index 26)
    const pool = node_forge.random.pools[26];

    // Ensure a clean state for the test – reset the message length counters.
    // The pool object contains an internal md object that tracks the length.
    if (pool.md) {
      pool.md.messageLength = 0;
      // fullMessageLength is an array of two 32‑bit words used by the implementation.
      if (Array.isArray(pool.md.fullMessageLength)) {
        pool.md.fullMessageLength[0] = 0;
        pool.md.fullMessageLength[1] = 0;
      }
    }

    // First update – simple ASCII string, UTF‑8 encoding.
    const msg1 = 'hello';
    const mdAfterFirst = pool.update(msg1, 'utf8');
    // The message length should equal the number of bytes added (5 for "hello").
    assert.strictEqual(mdAfterFirst.messageLength, msg1.length,
      'Message length after first update is incorrect');

    // Second update – another ASCII string.
    const msg2 = 'world!';
    const mdAfterSecond = pool.update(msg2, 'utf8');
    // Length should be cumulative (5 + 6 = 11).
    const expectedLength = msg1.length + msg2.length;
    assert.strictEqual(mdAfterSecond.messageLength, expectedLength,
      'Message length after second update is incorrect');

    // Verify that the pool's internal md object reflects the same cumulative length.
    assert.strictEqual(pool.md.messageLength, expectedLength,
      'Pool internal message length does not match expected cumulative length');

    done();
  });
});