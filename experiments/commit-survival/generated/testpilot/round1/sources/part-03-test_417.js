let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[26].update', function (done) {
    // Grab the 27th entropy pool (index 26)
    const pool = node_forge.random.pools[26];

    // Ensure a clean state for the test – reset the internal message‑digest.
    // The pool uses a SHA‑256 digest (forge.md.sha256.create()).
    if (pool.md) {
      // `start()` re‑initialises the digest and clears its length counters.
      pool.md.start();
    } else {
      // If for some reason the md object is missing, fail early.
      throw new Error('Entropy pool does not contain an md object');
    }

    // First update – simple ASCII string, UTF‑8 encoding.
    const msg1 = 'hello';
    pool.update(msg1, 'utf8');

    // The message length should equal the number of bytes added (5 for "hello").
    assert.strictEqual(
      pool.md.messageLength,
      msg1.length,
      'Message length after first update is incorrect'
    );

    // Second update – another ASCII string.
    const msg2 = 'world!';
    pool.update(msg2, 'utf8');

    // Length should be cumulative (5 + 6 = 11).
    const expectedLength = msg1.length + msg2.length;
    assert.strictEqual(
      pool.md.messageLength,
      expectedLength,
      'Message length after second update is incorrect'
    );

    // Verify that the pool's internal md object reflects the same cumulative length.
    // (We already read it directly from pool.md, but this double‑check mirrors the
    // original intent of the test.)
    assert.strictEqual(
      pool.md.messageLength,
      expectedLength,
      'Pool internal message length does not match expected cumulative length'
    );

    done();
  });
});