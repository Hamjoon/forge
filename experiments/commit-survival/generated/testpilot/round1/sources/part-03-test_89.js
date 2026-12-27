let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.deflate', function(done) {
        // Input data to compress
        const input = 'The quick brown fox jumps over the lazy dog';

        // ------------------------------------------------------------
        // 1. Get the full (zlib‑wrapped) compressed data using the
        //    underlying API directly (no raw stripping).
        // ------------------------------------------------------------
        // api.deflate expects a base64‑encoded string and returns an
        // object whose `rval` property is a base64‑encoded compressed
        // string.
        const fullBase64 = node_forge.deflate(node_forge.util.encode64(input)).rval;
        const full = node_forge.util.decode64(fullBase64); // binary string

        // ------------------------------------------------------------
        // 2. Use the wrapper (node_forge.util.deflate) with raw = false.
        //    It should return exactly the same binary string as `full`.
        // ------------------------------------------------------------
        const wrapperFull = node_forge.util.deflate(node_forge, input, false);
        assert.strictEqual(
            wrapperFull,
            full,
            'wrapper output with raw = false should match direct API output'
        );

        // ------------------------------------------------------------
        // 3. Use the wrapper with raw = true – this should strip the
        //    2‑byte zlib header and the 4‑byte Adler‑32 trailer.
        // ------------------------------------------------------------
        const raw = node_forge.util.deflate(node_forge, input, true);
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