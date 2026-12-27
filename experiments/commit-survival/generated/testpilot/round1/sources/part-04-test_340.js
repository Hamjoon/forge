let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test forge.sha1 digest API and empty‑string hash', function (done) {
    // --------------------------------------------------------------
    // 1️⃣  Verify that the digest object returned by a pool *is* a
    //     Forge message‑digest instance (has the expected API).
    // --------------------------------------------------------------
    const poolDigest = forge.random.pools[6].digest(); // existing API
    assert.ok(poolDigest, 'Digest object should be truthy');
    assert.equal(typeof poolDigest.getBytes, 'function', 'Digest should have getBytes()');
    assert.equal(typeof poolDigest.toHex, 'function', 'Digest should have toHex()');

    // --------------------------------------------------------------
    // 2️⃣  The pool digest is *not* guaranteed to be the hash of an
    //     empty string – the pool is usually pre‑seeded with entropy.
    //     Therefore we create a fresh SHA‑1 digest ourselves and test
    //     the well‑known empty‑string hash.
    // --------------------------------------------------------------
    const md = forge.md.sha1.create();   // fresh SHA‑1 instance
    const expectedHex = 'da39a3ee5e6b4b0d3255bfef95601890afd80709';
    const actualHex   = md.digest().toHex(); // digest of empty input

    assert.equal(actualHex, expectedHex,
      'Digest of empty input should match SHA‑1 of empty string');

    // --------------------------------------------------------------
    // 3️⃣  Verify the byte length (SHA‑1 produces 20 bytes).
    // --------------------------------------------------------------
    const bytes = md.digest().getBytes();
    assert.equal(bytes.length, 20,
      'Digest byte length should be 20 for SHA‑1');

    done();
  });
});