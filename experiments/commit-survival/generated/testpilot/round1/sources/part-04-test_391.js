let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[17].update', function(done) {
    // Grab the pool we want to test
    const pool = node_forge.random.pools[17];

    // --- UTF-8 encoded input -------------------------------------------------
    // Record the message length before the update
    const beforeUtf8 = pool.md.messageLength;

    // A character that is encoded as two UTF‑8 bytes (U+00E9)
    const utf8Str = 'é';
    const encodedUtf8 = node_forge.util.encodeUtf8(utf8Str);
    const expectedUtf8Inc = encodedUtf8.length; // should be 2

    // Call update with explicit 'utf8' encoding
    const mdAfterUtf8 = pool.update(utf8Str, 'utf8');

    // Verify that the returned object is the pool's internal md instance
    assert.strictEqual(mdAfterUtf8, pool.md, 'update should return the internal md object');

    // Verify that the message length increased by the number of UTF‑8 bytes
    const afterUtf8 = pool.md.messageLength;
    assert.strictEqual(
      afterUtf8,
      beforeUtf8 + expectedUtf8Inc,
      `messageLength should increase by ${expectedUtf8Inc} (UTF‑8 encoded bytes)`
    );

    // --- Raw binary input (no UTF‑8 conversion) -----------------------------
    // Use a raw binary string (each character is a single byte)
    const rawStr = '\x01\x02\x03\x04';
    const beforeRaw = pool.md.messageLength;
    const expectedRawInc = rawStr.length; // 4 bytes

    // Call update without specifying 'utf8' (no conversion should happen)
    const mdAfterRaw = pool.update(rawStr);

    // Verify that the same md object is returned
    assert.strictEqual(mdAfterRaw, pool.md, 'update should return the internal md object for raw input');

    // Verify that the message length increased by the raw byte length
    const afterRaw = pool.md.messageLength;
    assert.strictEqual(
      afterRaw,
      beforeRaw + expectedRawInc,
      `messageLength should increase by ${expectedRawInc} (raw bytes)`
    );

    done();
  });
});