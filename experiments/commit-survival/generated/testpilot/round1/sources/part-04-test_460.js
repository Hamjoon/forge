let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[30].digest', function(done) {
    // Grab the 31st entropy pool (index 30)
    const pool = forge.random.pools[30];

    // First digest – should be a 32‑byte SHA‑256 result
    const digest1 = pool.digest();
    // The digest is a forge ByteStringBuffer
    assert(digest1 instanceof forge.util.ByteStringBuffer,
      'digest should be a ByteStringBuffer');
    // Length must be 32 bytes (256 bits)
    assert.strictEqual(digest1.length(), 32,
      'digest length should be 32 bytes');
    // Hex representation must be 64 hex characters
    const hex1 = digest1.toHex();
    assert.match(hex1, /^[0-9a-f]{64}$/,
      'hex string should be 64 lowercase hex characters');

    // Add some entropy to the pool – this should change the internal state
    // (use putBytes to write directly into the pool's buffer)
    pool.putBytes('additional entropy for testing');

    // Second digest – should differ from the first one
    const digest2 = pool.digest();
    assert(digest2 instanceof forge.util.ByteStringBuffer,
      'second digest should also be a ByteStringBuffer');
    assert.strictEqual(digest2.length(), 32,
      'second digest length should be 32 bytes');
    const hex2 = digest2.toHex();
    assert.notStrictEqual(hex2, hex1,
      'digest after seeding should differ from the previous digest');

    done();
  });
});