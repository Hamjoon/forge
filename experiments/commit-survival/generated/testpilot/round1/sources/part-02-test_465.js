let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[31].update', function (done) {
    // Grab the 32nd random pool (index 31)
    const pool = node_forge.random.pools[31];
    // In some versions the MD instance is stored on `md`, in others on `_md`.
    const md = pool.md || pool._md;
    if (!md) {
      return done(new Error('Unable to locate the MD instance on the random pool.'));
    }

    // Helper to clone the fullMessageLength array
    const cloneFull = (arr) => arr.map(v => v);

    // ---------- Test UTF‑8 encoding handling ----------
    const utf8Msg = 'hello 🌍'; // contains multibyte characters
    const initialMsgLen = md.messageLength;
    const initialFull = cloneFull(md.fullMessageLength);

    // Perform the update with explicit 'utf8' encoding
    pool.update(utf8Msg, 'utf8');

    // The message should have been UTF‑8 encoded before length accounting
    const encoded = node_forge.util.encodeUtf8(utf8Msg);
    const addedLen = encoded.length;

    // Verify that the total message length increased correctly
    assert.strictEqual(
      md.messageLength,
      initialMsgLen + addedLen,
      'md.messageLength should increase by the UTF‑8 byte length of the input'
    );

    // For small lengths there is no overflow, so fullMessageLength[0] should match
    const expectedFull0 = (initialFull[0] + addedLen) >>> 0;
    assert.strictEqual(
      md.fullMessageLength[0],
      expectedFull0,
      'fullMessageLength[0] should reflect the added length (no overflow)'
    );

    // ---------- Test raw byte handling (no encoding) ----------
    const rawMsg = '\x00\x01\x02\x03\x04';
    const beforeRawLen = md.messageLength;
    const beforeRawFull = cloneFull(md.fullMessageLength);

    // Update without specifying encoding (treated as raw bytes)
    pool.update(rawMsg);

    // Length should increase by the raw string length
    const rawAdded = rawMsg.length;
    assert.strictEqual(
      md.messageLength,
      beforeRawLen + rawAdded,
      'md.messageLength should increase by raw byte length when no encoding is given'
    );

    // Verify fullMessageLength[0] again (still no overflow for this small addition)
    const expectedRawFull0 = (beforeRawFull[0] + rawAdded) >>> 0;
    assert.strictEqual(
      md.fullMessageLength[0],
      expectedRawFull0,
      'fullMessageLength[0] should reflect the added raw byte length'
    );

    // ---------- Ensure internal buffer compacting does not throw ----------
    // Force the internal buffer to exceed 2K by repeatedly adding data
    const largeChunk = 'a'.repeat(2100);
    pool.update(largeChunk);

    // After the update the buffer should have been compacted if needed;
    // we simply assert that the buffer still exists and is a ByteBuffer.
    assert(
      pool._input && typeof pool._input.compact === 'function',
      'internal input buffer should still be present after large update'
    );

    done();
  });
});