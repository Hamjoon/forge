let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[16].start', function(done) {
    // Grab the 16‑byte entropy pool
    const pool = node_forge.random.pools[16];

    // Start (initialize) the pool – this should not throw
    assert.doesNotThrow(() => pool.start(), 'pool.start() should not throw');

    // Generate some random bytes using the pool
    const bytes = node_forge.random.getBytesSync(16);
    // node-forge returns a binary string; ensure the length is correct
    assert.strictEqual(bytes.length, 16, 'should return 16 bytes');

    // The bytes should not be all zeroes (very unlikely, but a sanity check)
    const allZero = bytes.spl    })
})