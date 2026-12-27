let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.random.pools[8].digest', function (done) {
        // Obtain the digest from pool index 8
        const digest = node_forge.random.pools[8].digest();

        // SHA‑256 of an empty string is a known constant.
        const expectedHex = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
        const expectedBytes = node_forge.util.hexToBytes(expectedHex); // binary string

        // The digest may be returned as a binary string (old versions) or as a Buffer (newer versions).
        // Normalise it to a Buffer for comparison.
        let digestBuf;
        if (typeof digest === 'string') {
            // binary string – convert to Buffer using 'binary' encoding
            digestBuf = Buffer.from(digest, 'binary');
        } else if (Buffer.isBuffer(digest)) {
            // already a Buffer
            digestBuf = digest;
        } else {
            // Unexpected type – fail the test
            assert.fail(`Unexpected digest type: ${typeof digest}`);
        }

        // Verify length (SHA‑256 output is 32 bytes)
        assert.strictEqual(digestBuf.length, 32, 'Digest length should be 32 bytes');

        // Convert the expected binary string to a Buffer for comparison
        const expectedBuf = Buffer.from(expectedBytes, 'binary');

        // Verify that the pool digest matches the expected value for an empty pool.
        assert.ok(digestBuf.equals(expectedBuf), 'Digest does not match expected SHA‑256 of empty string');

        done();
    });
});