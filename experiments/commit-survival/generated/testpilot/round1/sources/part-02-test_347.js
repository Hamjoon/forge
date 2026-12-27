let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[7].update', function (done) {
    // -----------------------------------------------------------------
    // NOTE:
    // In recent versions of node‑forge the default `random` object is a
    // singleton PRNG that may not have its entropy pools materialised
    // until a fresh instance is created.  To guarantee that the pools
    // (and their internal `md` objects) exist we explicitly create a new
    // PRNG instance and work with that.
    // -----------------------------------------------------------------
    const prng = node_forge.random.createInstance();   // <-- fresh PRNG
    const pool = prng.pools[7];                        // 8th entropy pool
    assert(pool, 'Pool should exist');

    // The pool uses a message‑digest (md) to track length.
    const md = pool.md;
    assert(md, 'md should exist on the pool');

    // Helper to get a copy of the fullMessageLength array
    const copyFull = () => md.fullMessageLength.slice();

    // -----------------------------------------------------------------
    // --- Test simple ASCII string ------------------------------------
    // -----------------------------------------------------------------
    const ascii = 'abc';
    const initialMsgLen = md.messageLength;
    const initialFull = copyFull();

    // Update with explicit utf8 encoding
    const ret = pool.update(ascii, 'utf8');
    assert.strictEqual(ret, md, 'update should return the md object');

    // Expected length in bytes (utf8 encoding of ASCII is same length)
    const asciiByteLen = node_forge.util.encodeUtf8(ascii).length;
    assert.strictEqual(
      md.messageLength,
      initialMsgLen + asciiByteLen,
      'messageLength should increase by ascii byte length'
    );

    // fullMessageLength[1] should increase, [0] unchanged (no overflow)
    const expectedFull1 = (initialFull[1] + asciiByteLen) >>> 0;
    assert.strictEqual(
      md.fullMessageLength[0],
      initialFull[0],
      'fullMessageLength[0] should stay the same for non‑overflow'
    );
    assert.strictEqual(
      md.fullMessageLength[1],
      expectedFull1,
      'fullMessageLength[1] should increase by ascii byte length'
    );

    // -----------------------------------------------------------------
    // --- Test multibyte UTF‑8 string ---------------------------------
    // -----------------------------------------------------------------
    const multibyte = 'é'; // U+00E9, encoded as 0xC3 0xA9 (2 bytes)
    const beforeMsgLen2 = md.messageLength;
    const beforeFull2 = copyFull();

    const ret2 = pool.update(multibyte, 'utf8');
    assert.strictEqual(ret2, md, 'update should still return the md object');

    const multibyteByteLen = node_forge.util.encodeUtf8(multibyte).length;
    assert.strictEqual(multibyteByteLen, 2, 'utf8 encoding of "é" should be 2 bytes');

    assert.strictEqual(
      md.messageLength,
      beforeMsgLen2 + multibyteByteLen,
      'messageLength should increase by multibyte length'
    );

    // Again, no overflow expected
    const expectedFull1b = (beforeFull2[1] + multibyteByteLen) >>> 0;
    assert.strictEqual(
      md.fullMessageLength[0],
      beforeFull2[0],
      'fullMessageLength[0] unchanged after multibyte update'
    );
    assert.strictEqual(
      md.fullMessageLength[1],
      expectedFull1b,
      'fullMessageLength[1] increased by multibyte length'
    );

    done();
  });
});