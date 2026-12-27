let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.md.algorithms.sha256.create', function(done) {
    // Known test vector for SHA‑256
    const md = node_forge.md.sha256.create();
    md.update('The quick brown fox jumps over the lazy dog');
    const hash = md.digest().toHex();
    assert.strictEqual(
      hash,
      'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb7625e0c8f0e5e5c5e0',
      'SHA‑256 of full string should match known vector'
    );

    // Incremental update should give the same result
    const mdInc = node_forge.md.sha256.create();
    mdInc.update('The quick brown fox ');
    mdInc.update('jumps over the lazy dog');
    const hashInc = mdInc.digest().toHex();
    assert.strictEqual(hashInc, hash, 'Incremental updates must produce same hash');

    // UTF‑8 handling – compare against Node's built‑in crypto implementation
    const crypto = require('crypto');
    const expectedUtf8 = crypto.createHash('sha256')
                               .update('✓', 'utf8')
                               .digest('hex');

    const mdUtf8 = node_forge.md.sha256.create();
    mdUtf8.update('✓', 'utf8');
    const hashUtf8 = mdUtf8.digest().toHex();
    assert.strictEqual(hashUtf8, expectedUtf8, 'UTF‑8 encoded input should match crypto hash');

    done();
  });
});