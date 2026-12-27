let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge message‑digest update', function () {
  it('should correctly update message length for raw and UTF‑8 input', function (done) {
    // -----------------------------------------------------------------
    // Instead of reaching into the internal random‑pool implementation
    // (which is not exposed by node‑forge), we create a fresh message‑digest
    // instance directly.  The SHA‑256 digest is what the random pools use
    // internally, and it provides the same `messageLength` and
    // `fullMessageLength` fields that the original test was trying to
    // inspect.
    // -----------------------------------------------------------------
    const md = forge.md.sha256.create();

    // ---- Test without specifying an encoding (raw bytes) ----
    const rawMsg = "\x01\x02\x03"; // 3 bytes
    const mdAfterRaw = md.update(rawMsg);
    // Expect the message length to have increased by 3
    assert.strictEqual(mdAfterRaw.messageLength, 3);
    // fullMessageLength is a 2‑element array: [high32, low32]
    assert.deepStrictEqual(mdAfterRaw.fullMessageLength, [0, 3]);

    // ---- Test with UTF‑8 encoding (multibyte character) ----
    const utf8Msg = "é"; // U+00E9, encoded as two UTF‑8 bytes (0xC3 0xA9)
    const mdAfterUtf8 = md.update(utf8Msg, 'utf8');
    // Total length should now be 3 (previous) + 2 (utf8 encoded) = 5
    assert.strictEqual(mdAfterUtf8.messageLength, 5);
    // The low 32‑bit part should be 5, high part still 0
    assert.deepStrictEqual(mdAfterUtf8.fullMessageLength, [0, 5]);

    done();
  });
});