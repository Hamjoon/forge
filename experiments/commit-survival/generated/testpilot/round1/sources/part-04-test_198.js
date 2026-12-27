let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pki.pbe.opensslDeriveBytes', function(done) {
        // Arrange: known inputs
        const password = 'testpassword';
        const salt = 'salty123';               // 8‑byte salt (as a string)
        const dkLen = 32;                      // desired length in bytes

        // Act: derive bytes using the function under test
        const derived = node_forge.pbe.opensslDeriveBytes(password, salt, dkLen);
        const derivedHex = node_forge.util.bytesToHex(derived);

        // Compute the expected value using the same algorithm but without calling
        // opensslDeriveBytes (i.e. reproducing the EVP_BytesToKey MD5 loop manually)
        let expectedBytes = '';
        let previous = '';
        const md = node_forge.md.md5; // default hash used by opensslDeriveBytes

        while (expectedBytes.length < dkLen) {
            const hash = md.create();
            hash.start();
            hash.update(previous + password + salt);
            previous = hash.digest().getBytes();
            expectedBytes += previous;
        }
        expectedBytes = expectedBytes.slice(0, dkLen);
        const expectedHex = node_forge.util.bytesToHex(expectedBytes);

        // Assert: the two hex strings must be identical
        assert.strictEqual(derivedHex, expectedHex, 'Derived bytes do not match expected value');

        done();
    });
});