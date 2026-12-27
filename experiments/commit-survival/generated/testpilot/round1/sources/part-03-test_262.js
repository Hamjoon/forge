let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.md.sha256.create', function () {
    // Message to hash
    const message = 'The quick brown fox jumps over the lazy dog';

    // Expected SHA-256 using Node's built‑in crypto module
    const crypto = require('crypto');
    const expectedHex = crypto.createHash('sha256').update(message).digest('hex');

    // Compute SHA-256 using node‑forge
    const md = node_forge.md.sha256.create();
    md.update(message);
    const actualHex = md.digest().toHex();

    // Verify that both digests match
    assert.strictEqual(
      actualHex,
      expectedHex,
      'node-forge SHA‑256 digest does not match expected value'
    );
  });
});