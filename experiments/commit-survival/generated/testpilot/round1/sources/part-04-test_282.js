let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.md.algorithms.sha1.create', function(done) {
    // Expected SHA-1 hash for "The quick brown fox jumps over the lazy dog"
    const expectedHex = '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12';

    // 1. Single‑call update
    const md1 = node_forge.md.sha1.create();
    md1.update('The quick brown fox jumps over the lazy dog');
    const digest1 = md1.digest().toHex();
    assert.strictEqual(digest1, expectedHex, 'SHA‑1 hash should match the known value (single update)');

    // 2. Multiple incremental updates
    const md2 = node_forge.md.sha1.create();
    md2.update('The quick brown fox ');
    md2.update('jumps over the lazy dog');
    const digest2 = md2.digest().toHex();
    assert.strictEqual(digest2, expectedHex, 'SHA‑1 hash should match the known value (incremental updates)');

    // 3. Verify that the internal state can be reused after start()
    const md3 = node_forge.md.sha1.create();
    md3.update('abc');
    const firstDigest = md3.digest().toHex();
    // Restart the digest and compute again
    md3.start();
    md3.update('abc');
    const secondDigest = md3.digest().toHex();
    assert.strictEqual(firstDigest, secondDigest, 'Digest after restart should be identical');

    done();
  });
});