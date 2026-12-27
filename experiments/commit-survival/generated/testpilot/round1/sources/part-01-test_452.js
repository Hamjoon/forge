let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[29].digest', function(done) {
    // Grab the 30th random pool (index 29)
    const pool = node_forge.random.pools[29];
    assert.ok(pool, 'Pool at index 29 should exist');

    // Compute two digests back‑to‑back – the pool state should not change
    const digest1 = pool.digest();
    const digest2 = pool.digest();

    // Verify the returned object looks like a forge ByteStringBuffer
    assert.ok(digest1 && typeof digest1.toHex === 'function',
      'digest() should return a forge ByteStringBuffer');

    // The SHA‑256 digest should be 32 bytes → 64 hex characters
    const hex1 = digest1.toHex();
    const hex2 = digest2.toHex();
    assert.strictEqual(hex1.length, 64,
      'SHA‑256 digest hex string should be 64 characters long');
    assert.strictEqual(hex2.length, 64,
      'SHA‑256 digest hex string should be 64 characters long');

    // Consecutive digests without reseeding must be identical
    assert.strictEqual(hex1, hex2,
      'Two consecutive digests from the same pool should be equal');

    done();
  });
});