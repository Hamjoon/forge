let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[23].update', function(done) {
    // Grab the specific entropy pool using the public API
    const pool = node_forge.random.getPool(23);
    assert(pool, 'random pool 23 should exist');

    // The pool holds a message‑digest (md) object that tracks the length of data
    const md = pool.md;
    assert(md && typeof md.messageLength === 'number',
      'pool should expose a md object with a numeric messageLength');

    // Record the initial length
    const initialLen = md.messageLength;

    // ---- Simple ASCII update -------------------------------------------------
    const asciiMsg = 'abc';               // 3 bytes
    const ret1 = pool.update(asciiMsg);   // default encoding (binary)
    // The method should return the md object itself
    assert.strictEqual(ret1, md, 'update should return the md object');
    // Length should have increased by the number of bytes supplied
    assert.strictEqual(md.messageLength, initialLen + asciiMsg.length,
      'messageLength should increase by the ASCII message length');

    // ---- UTF‑8 update with multibyte characters -----------------------------
    const beforeUtf8 = md.messageLength;
    const utf8Msg = 'é';                  // U+00E9 → 2 bytes in UTF‑8
    const ret2 = pool.update(utf8Msg, 'utf8');
    assert.strictEqual(ret2, md, 'update should still return the md object');
    // After encoding to UTF‑8, the length increase should be 2 bytes
    assert.strictEqual(md.messageLength, beforeUtf8 + 2,
      'messageLength should increase by the UTF‑8 encoded byte length');

    // ---- Verify that subsequent calls continue to accumulate correctly -------
    const moreMsg = 'hello';
    const expectedIncrease = moreMsg.length; // 5 bytes (ASCII)
    const beforeMore = md.messageLength;
    pool.update(moreMsg);
    assert.strictEqual(md.messageLength, beforeMore + expectedIncrease,
      'subsequent updates should keep accumulating length');

    done();
  });
});