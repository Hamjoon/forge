let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.kdf.kdf2', function(done) {
    // Create two different message digest objects
    const mdSha256 = forge.md.sha256.create();
    const mdSha1   = forge.md.sha1.create();

    // KDF2 with SHA‑256 and a digest length of 32 bytes
    const kdf256 = forge.kdf.kdf2(mdSha256, 32);
    // KDF2 with SHA‑1 and a digest length of 20 bytes
    const kdf1   = forge.kdf.kdf2(mdSha1, 20);

    // Input secret Z (as a forge buffer)
    const Z = forge.util.createBuffer('test-secret');

    // Derive 48‑byte keys
    const key256a = kdf256(Z, 48);
    const key256b = kdf256(Z, 48); // same inputs → same output
    const key1    = kdf1(Z, 48);   // different digest → different output

    // Verify length of derived keys
    assert.strictEqual(key256a.length(), 48, 'SHA‑256 KDF2 should output 48 bytes');
    assert.strictEqual(key1.length(), 48,    'SHA‑1 KDF2 should output 48 bytes');

    // Verify deterministic output for identical inputs
    assert.strictEqual(key256a.bytes(), key256b.bytes(),
      'KDF2 must be deterministic for same inputs');

    // Verify that different digests produce different keys
    assert.notStrictEqual(key256a.bytes(), key1.bytes(),
      'Different digests should yield different keys');

    // Verify that changing the secret changes the output
    const Z2 = forge.util.createBuffer('different-secret');
    const key256c = kdf256(Z2, 48);
    assert.notStrictEqual(key256a.bytes(), key256c.bytes(),
      'Different Z values should yield different keys');

    done();
  });
});