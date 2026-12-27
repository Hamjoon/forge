let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[11].digest', function(done) {
    // Grab the pool
    const pool = node_forge.random.pools[11];

    // Ensure the digest method exists
    assert.ok(typeof pool.digest === 'function', 'digest should be a function');

    // First digest – should be a ByteStringBuffer of 32 bytes (SHA‑256 output)
    const firstDigest = pool.digest();
    assert.ok(firstDigest instanceof node_forge.util.ByteStringBuffer, 'digest should return a ByteStringBuffer');
    assert.strictEqual(firstDigest.length(), 32, 'SHA‑256 digest length should be 32 bytes');
    const firstHex = firstDigest.toHex();
    assert.strictEqual(firstHex.length, 64, 'Hex representation should be 64 characters');

    // Calling digest again without any state change should give the same result
    const secondDigest = pool.digest();
    assert.strictEqual(secondDigest.toHex(), firstHex, 'Digest should be deterministic without state changes');

    // Introduce some entropy by pulling a random byte (this updates the pool)
    node_forge.random.getBytesSync(1);

    // Digest after state change should differ
    const afterDigest = pool.digest();
    const afterHex = afterDigest.toHex();
    assert.notStrictEqual(afterHex, firstHex, 'Digest should change after pool state is updated');

    done();
  });
});