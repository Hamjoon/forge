let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[0].update', function (done) {
    const pool = node_forge.random.pools[0];

    // -----------------------------------------------------------------
    // The pool’s internal message‑digest (`md`) is lazily created the
    // first time `update` is called.  Accessing `pool.md` before that
    // results in `undefined`, which caused the original failure.
    // -----------------------------------------------------------------
    // Initialise the digest (if it isn’t already) by feeding an empty
    // string – this creates the `md` object without affecting the
    // entropy count.
    if (!pool.md) {
      pool.update('', 'utf8');
    }

    // Capture the initial state of the digest.
    const startMessageLength = pool.md.messageLength;
    const startFullMessageLength = pool.md.fullMessageLength.slice();

    // -----------------------------------------------------------------
    // 1. Simple ASCII string – should add exactly its byte length.
    // -----------------------------------------------------------------
    pool.update('abc', 'utf8');
    assert.strictEqual(
      pool.md.messageLength,
      startMessageLength + 3,
      'ASCII update should increase messageLength by 3'
    );
    assert.strictEqual(
      pool.md.fullMessageLength[0],
      startFullMessageLength[0] + 3,
      'fullMessageLength[0] should increase by 3 for ASCII'
    );

    // -----------------------------------------------------------------
    // 2. Multi‑byte UTF‑8 character (emoji). In UTF‑8 this is 4 bytes.
    // -----------------------------------------------------------------
    const beforeEmojiLength = pool.md.messageLength;
    const beforeFull0 = pool.md.fullMessageLength[0];
    pool.update('😀', 'utf8'); // U+1F600, 4 bytes in UTF‑8
    assert.strictEqual(
      pool.md.messageLength,
      beforeEmojiLength + 4,
      'Emoji update should increase messageLength by 4'
    );
    assert.strictEqual(
      pool.md.fullMessageLength[0],
      beforeFull0 + 4,
      'fullMessageLength[0] should increase by 4 for emoji'
    );

    // -----------------------------------------------------------------
    // 3. Non‑UTF‑8 encoding – the function should treat the string as raw bytes.
    // Using 'binary' (no conversion) – length should be the string length.
    // -----------------------------------------------------------------
    const beforeBinaryLength = pool.md.messageLength;
    const beforeFullBinary0 = pool.md.fullMessageLength[0];
    pool.update('xyz', 'binary');
    assert.strictEqual(
      pool.md.messageLength,
      beforeBinaryLength + 3,
      'Binary update should increase messageLength by raw string length (3)'
    );
    assert.strictEqual(
      pool.md.fullMessageLength[0],
      beforeFullBinary0 + 3,
      'fullMessageLength[0] should increase by 3 for binary input'
    );

    done();
  });
});