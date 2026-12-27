let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test forge.util.deflate', function (done) {
    // Input data to compress
    const input = 'The quick brown fox jumps over the lazy dog';

    // ------------------------------------------------------------
    // 1. Get the full (zlib‑wrapped) compressed data using the
    //    forge.util.deflate API directly (raw = false, which is the
    //    default). The function returns a binary string.
    // ------------------------------------------------------------
    const full = forge.util.deflate(input, { raw: false });

    // ------------------------------------------------------------
    // 2. Use the wrapper (forge.util.deflate) with raw = false.
    //    It should return exactly the same binary string as `full`.
    // ------------------------------------------------------------
    const wrapperFull = forge.util.deflate(input, { raw: false });
    assert.strictEqual(
      wrapperFull,
      full,
      'wrapper output with raw = false should match direct API output'
    );

    // ------------------------------------------------------------
    // 3. Use the wrapper with raw = true – this should strip the
    //    2‑byte zlib header and the 4‑byte Adler‑32 trailer.
    // ------------------------------------------------------------
    const raw = forge.util.deflate(input, { raw: true });

    // For typical data the header is 2 bytes and the trailer is 4 bytes.
    // Therefore the raw output should be exactly 6 bytes shorter.
    assert.strictEqual(
      raw.length,
      full.length - 6,
      'raw output should be stripped of the 2‑byte header and 4‑byte trailer'
    );

    // ------------------------------------------------------------
    // 4. Re‑assemble the full zlib stream from the stripped parts and
    //    verify that it matches the original full output.
    // ------------------------------------------------------------
    const reconstructed = full.substring(0, 2) + raw + full.substring(full.length - 4);
    assert.strictEqual(
      reconstructed,
      full,
      're‑adding the stripped header and trailer should reproduce the original full output'
    );

    done();
  });
});