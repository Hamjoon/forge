let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[30].digest', function (done) {
    // Ensure the pool at index 30 exists
    const pool = node_forge.random.pools[30];
    assert(pool, 'Expected pool at index 30 to exist');

    // Call digest twice
    const digest1 = pool.digest();
    const digest2 = pool.digest();

    // -----------------------------------------------------------------
    // The digest may be returned as a binary string *or* as a Node Buffer.
    // Accept either type and normalise it for the subsequent checks.
    // -----------------------------------------------------------------
    const normalise = d => (typeof d === 'string' ? d : Buffer.isBuffer(d) ? d.toString('binary') : '');

    const isValidDigest = d => typeof d === 'string' || Buffer.isBuffer(d);
    assert(isValidDigest(digest1), 'Digest should be a string or Buffer');
    assert(isValidDigest(digest2), 'Digest should be a string or Buffer');

    const d1 = normalise(digest1);
    const d2 = normalise(digest2);

    // The digest should be a non‑empty string (after normalisation)
    assert.strictEqual(typeof d1, 'string', 'Digest should be a string after normalisation');
    assert.ok(d1.length > 0, 'Digest should not be empty');

    // Two successive digests are expected to differ (entropy changes)
    // Use deep equality to cover both Buffer and string cases.
    assert.notDeepStrictEqual(digest1, digest2, 'Two successive digests should differ');

    done();
  });
});