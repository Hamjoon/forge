let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[17].digest', function(done) {
    // Obtain the specific random pool
    const pool = node_forge.random.pools[17];
    assert(pool, 'Pool 17 should exist');

    // First digest
    const digest1 = pool.digest();
    // Verify the returned object looks like a forge buffer
    assert(digest1 && typeof digest1.bytes === 'function',
      'Digest should be a forge ByteStringBuffer');

    // Verify length is 32 bytes (SHA‑256 output)
    const bytes1 = digest1.bytes();
    assert.strictEqual(bytes1.length, 32,
      'Digest length should be exactly 32 bytes');

    // Second digest – should be identical because digest does not mutate state
    const digest2 = pool.digest();
    const bytes2 = digest2.bytes();
    assert.strictEqual(bytes2, bytes1,
      'Digest should be deterministic and unchanged between calls');

    done();
  });
});