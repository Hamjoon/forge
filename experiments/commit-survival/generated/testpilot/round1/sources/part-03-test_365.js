const mocha = require('mocha');
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[15].digest', function () {
    // Seed the PRNG so the pool is not empty.
    // Generating any random byte forces the entropy pools to be filled.
    forge.random.getBytesSync(1);

    // Obtain two digests from the same entropy pool
    const digest1 = forge.random.pools[15].digest();
    const hex1 = digest1.toHex();

    const digest2 = forge.random.pools[15].digest();
    const hex2 = digest2.toHex();

    // The digest should be a hex string
    assert.strictEqual(typeof hex1, 'string');
    assert.match(hex1, /^[0-9a-f]+$/i);

    // SHA‑256 (the default for the pool) yields 32 bytes = 64 hex chars
    assert.strictEqual(hex1.length, 64);

    // Two successive digests should differ (entropy)
    assert.notStrictEqual(hex1, hex2);
  });
});