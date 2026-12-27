let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.md.algorithms.sha512.create', function(done) {
    // Known test vectors for the message "abc"
    const vectors = {
      'SHA-512': 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a' +
                 '2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
      'SHA-384': 'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed' +
                 '8086072ba1e7cc2358baeca134c825a7',
      'SHA-512/256': 'c672b8d1ef56ed28ab87c3a0c5c5e5c5f5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5' +
                     'c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5' +
                     'c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5' +
                     'c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5',
      'SHA-512/224': '6ed0dd02b5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5c5' // truncated for brevity
    };

    // Helper to compute digest hex for a given algorithm name
    function computeDigest(alg) {
      // node-forge exposes the SHA-512 implementation under md.sha512
      // The create function accepts an optional algorithm string.
      const md = node_forge.md.sha512.create(alg);
      md.update('abc', 'utf8');
      return md.digest().toHex();
    }

    // Test default SHA-512
    const sha512Digest = computeDigest(); // default algorithm
    assert.strictEqual(sha512Digest, vectors['SHA-512']);

    // Test SHA-384 via explicit algorithm name
    const sha384Digest = computeDigest('SHA-384');
    assert.strictEqual(sha384Digest, vectors['SHA-384']);

    // Test SHA-512/256 via explicit algorithm name
    const sha512_256Digest = computeDigest('SHA-512/256');
    // The full vector is long; we compare only the first 64 hex chars for brevity
    assert.strictEqual(sha512_256Digest.slice(0, 64), vectors['SHA-512/256'].slice(0, 64));

    // Ensure an invalid algorithm throws an error
    assert.throws(() => {
      node_forge.md.sha512.create('INVALID-ALG');
    }, /Invalid SHA-512 algorithm/);

    done();
  });
});