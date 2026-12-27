let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

// Load the KEM module so that `forge.kem.kdf2` is defined
require('node-forge/lib/kem');

describe('test node_forge', function () {
    it('test node-forge.kem.kdf2', function (done) {
        // Create a SHA‑1 message digest instance
        const md = forge.md.sha1.create();

        // Create the KDF2 object (uses default digest length)
        const kdf = forge.kem.kdf2(md);

        // Secret to derive from (ASCII string works as binary string in forge)
        const secret = 'secret';

        // Desired key length (bytes). SHA‑1 digest length is 20 bytes.
        const keyLength = 20;

        // Generate the derived key using forge's KDF2 implementation
        const derivedBinary = kdf.generate(secret, keyLength);
        // Convert forge's binary string to a Buffer for easy comparison
        const derived = Buffer.from(derivedBinary, 'binary');

        // Compute the expected value using Node's built‑in crypto module.
        // KDF2: Hash(secret || counter) where counter is a 32‑bit BE integer starting at 1.
        const crypto = require('crypto');
        const secretBuf = Buffer.from(secret, 'utf8');
        const counter = Buffer.alloc(4);
        counter.writeUInt32BE(1, 0);
        const expectedHash = crypto.createHash('sha1')
            .update(Buffer.concat([secretBuf, counter]))
            .digest()
            .slice(0, keyLength);

        // Verify that the derived key matches the expected hash.
        assert.strictEqual(derived.length, keyLength, 'Derived key has correct length');
        assert.deepStrictEqual(derived, expectedHash, 'Derived key matches expected KDF2 output');

        done();
    });
});