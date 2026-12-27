let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.mgf.mgf1.create', function(done) {
        // Use SHA‑1 for deterministic digest length (20 bytes)
        const md = node_forge.md.sha1.create();
        const mgf = node_forge.mgf.mgf1.create(md);

        // Helper to compute the expected mask using the same algorithm
        function expectedMask(seed, maskLen) {
            const t = new node_forge.util.ByteBuffer();
            const hLen = md.digestLength;
            const iterations = Math.ceil(maskLen / hLen);
            for (let i = 0; i < iterations; ++i) {
                // C = I2OSP(i, 4)
                const c = new node_forge.util.ByteBuffer();
                c.putInt32(i);
                // Hash(seed || C)
                const iterMd = node_forge.md.sha1.create();
                iterMd.start();
                iterMd.update(seed + c.getBytes());
                t.putBuffer(iterMd.digest());
            }
            // Truncate to the requested length
            t.truncate(t.length() - maskLen);
            return t.getBytes();
        }

        // Test vectors
        const seed = 'test-seed';
        const maskLengths = [
            0,                                 // edge case: zero length
            md.digestLength,                   // exactly one block
            md.digestLength * 2 + 5            // multiple blocks with truncation
        ];

        maskLengths.forEach(maskLen => {
            const generated = mgf.generate(seed, maskLen);
            const expected = expectedMask(seed, maskLen);
            assert.strictEqual(generated, expected, `Mask length ${maskLen} bytes`);
        });

        // Additional sanity check: empty seed produces hash of counter only
        const emptySeedMask = mgf.generate('', md.digestLength);
        const mdCheck = node_forge.md.sha1.create();
        mdCheck.start();
        // Counter 0 => four zero bytes
        mdCheck.update('\x00\x00\x00\x00');
        const expectedEmpty = mdCheck.digest().getBytes();
        assert.strictEqual(emptySeedMask, expectedEmpty, 'Empty seed mask mismatch');

        done();
    });
});