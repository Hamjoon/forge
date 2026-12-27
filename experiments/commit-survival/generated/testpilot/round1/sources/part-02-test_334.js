let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[4].digest', function(done) {
    // Grab the 5th entropy pool (index 4)
    const pool = node_forge.random.pools[4];

    // First digest – should be a 256‑bit (32‑byte) value represented as 64‑hex chars
    const firstHex = pool.digest().toHex();
    assert.strictEqual(typeof firstHex, 'string');
    assert.strictEqual(firstHex.length, 64, 'SHA‑256 digest should be 64 hex characters');

    // Digest again without adding any data – result must be identical
    const secondHex = pool.digest().toHex();
    assert.strictEqual(firstHex, secondHex, 'Digest without new entropy must be deterministic');

    // Add some entropy to the pool
    pool.update('some‑entropy‑data');

    // Digest after seeding – must differ from the previous digest
    const thirdHex = pool.digest().toHex();
    assert.notStrictEqual(firstHex, thirdHex, 'Digest after adding entropy should change');

    done();
  });
});