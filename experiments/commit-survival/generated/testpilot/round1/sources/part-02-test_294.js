let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.md.algorithms.sha512.sha256.create', function(done) {
    // Use Node's built‑in crypto as the reference implementation
    const crypto = require('crypto');
    const message = 'The quick brown fox jumps over the lazy dog';

    // Expected digest using crypto's SHA‑512/256
    const expectedHex = crypto.createHash('sha512-256')
                              .update(message, 'utf8')
                              .digest('hex');

    // Forge SHA‑512/256 implementation
    const md = node_forge.md.algorithms.sha512.sha256.create();
    md.update(message);
    const digest = md.digest();               // returns a forge ByteBuffer
    const actualHex = digest.toHex();

    // Verify length (256‑bit = 32 bytes = 64 hex chars) and value
    assert.strictEqual(actualHex.length, 64, 'Digest length should be 64 hex characters');
    assert.strictEqual(actualHex, expectedHex, 'Forge SHA‑512/256 digest should match Node crypto');

    done();
  });
});