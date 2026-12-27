let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
const crypto = require('crypto');

describe('test node_forge', function() {
  it('test node_forge.md.algorithms.sha512.sha256.create', function(done) {
    // Sample input
    const input = 'The quick brown fox jumps over the lazy dog';

    // Expected hash using Node's built‑in crypto (SHA‑512/256)
    const expectedHex = crypto.createHash('sha512-256')
                             .update(input, 'utf8')
                             .digest('hex');

    // Hash using node-forge's SHA‑512/256 implementation
    const md = node_forge.md.algorithms.sha512.sha256.create();
    md.update(input, 'utf8');
    const actualHex = md.digest().toHex();

    // Verify that both digests match
    assert.strictEqual(actualHex, expectedHex);
    done();
  });
});