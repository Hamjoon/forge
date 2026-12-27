let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[6].digest', function(done) {
    // Start the built‑in entropy collector so the pool has some state.
    node_forge.random.start();

    // Grab the 7th entropy pool (index 6) – this pool uses SHA‑256.
    const pool = node_forge.random.pools[6];

    // First digest
    const digest1 = pool.digest();
    // The digest should be a forge ByteStringBuffer (has getBytes method)
    assert.ok(digest1 && typeof digest1.getBytes === 'function',
      'digest should return a ByteStringBuffer');

    // SHA‑256 produces 32 bytes
    const bytes1 = digest1.getBytes();
    assert.strictEqual(bytes1.length, 32,
      'SHA‑256 digest length should be 32 bytes');

    // Second digest – the pool state changes after each digest,
    // so the output should differ (extremely unlikely to be identical).
    const digest2 = pool.digest();
    const bytes2 = digest2.getBytes();
    assert.notStrictEqual(bytes1, bytes2,
      'Two consecutive digests should differ');

    // Stop the entropy collector to clean up the timer.
    node_forge.random.stop();

    done();
  });
});