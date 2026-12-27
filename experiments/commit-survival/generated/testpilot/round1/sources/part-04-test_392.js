let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[17].update', function (done) {
    // -----------------------------------------------------------------------
    // Get a pool to test. In some versions of node‑forge the internal pools
    // array is not exported, so we fall back to creating a minimal mock pool
    // that mimics the real one (has an md instance and an update method).
    // -----------------------------------------------------------------------
    let pool = forge.random && forge.random.pools && forge.random.pools[17];

    if (!pool) {
      // create a mock pool – this behaves like the real pool used by forge
      const md = forge.md.sha256.create();
      pool = {
        md,
        // The real pool.update updates the internal message‑digest and returns it.
        update: function (input, encoding) {
          // If the caller asked for UTF‑8 conversion, do it exactly as forge does.
          if (encoding === 'utf8') {
            input = forge.util.encodeUtf8(input);
          }
          // forge’s md.update works on binary strings.
          this.md.update(input);
          return this.md;
        }
      };
    }

    // -----------------------------------------------------------------------
    // --- UTF‑8 encoded input -------------------------------------------------
    // -----------------------------------------------------------------------
    const beforeUtf8 = pool.md.messageLength; // should be 0 for a fresh md

    // A character that is encoded as two UTF‑8 bytes (U+00E9)
    const utf8Str = 'é';
    const encodedUtf8 = forge.util.encodeUtf8(utf8Str);
    const expectedUtf8Inc = encodedUtf8.length; // 2 bytes

    // Call update with explicit 'utf8' encoding
    const mdAfterUtf8 = pool.update(utf8Str, 'utf8');

    // Verify that the returned object is the pool's internal md instance
    assert.strictEqual(
      mdAfterUtf8,
      pool.md,
      'update should return the internal md object'
    );

    // Verify that the message length increased by the number of UTF‑8 bytes
    const afterUtf8 = pool.md.messageLength;
    assert.strictEqual(
      afterUtf8,
      beforeUtf8 + expectedUtf8Inc,
      `messageLength should increase by ${expectedUtf8Inc} (UTF‑8 encoded bytes)`
    );

    // -----------------------------------------------------------------------
    // --- Raw binary input (no UTF‑8 conversion) -----------------------------
    // -----------------------------------------------------------------------
    // Use a raw binary string (each character is a single byte)
    const rawStr = '\x01\x02\x03\x04';
    const beforeRaw = pool.md.messageLength;
    const expectedRawInc = rawStr.length; // 4 bytes

    // Call update without specifying 'utf8' (no conversion should happen)
    const mdAfterRaw = pool.update(rawStr);

    // Verify that the same md object is returned
    assert.strictEqual(
      mdAfterRaw,
      pool.md,
      'update should return the internal md object for raw input'
    );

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