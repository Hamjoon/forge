let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use a more conventional name

describe('test node_forge', function () {
  it('test node_forge.random.pools[28].update', function (done) {
    const pool = forge.random.pools[28];

    // -----------------------------------------------------------------
    // Ensure the pool has a digest (md) object – forge creates it lazily.
    // If it does not exist yet, initialise it with SHA‑256 (the default
    // algorithm used by the PRNG pools).
    // -----------------------------------------------------------------
    if (!pool.md) {
      pool.md = forge.md.sha256.create();
    }
    const md = pool.md;

    // Reset the internal MD state to a known baseline.
    md.messageLength = 0;
    // `fullMessageLength` is an array of two 32‑bit words.
    md.fullMessageLength = [0, 0];

    // -----------------------------------------------------------------
    // 1. Simple ASCII update (no encoding argument).
    // -----------------------------------------------------------------
    const ret1 = pool.update('abc');
    assert.strictEqual(ret1, md, 'update should return the md object');
    assert.strictEqual(
      md.messageLength,
      3,
      'messageLength should be 3 after updating with "abc"'
    );

    // -----------------------------------------------------------------
    // 2. UTF‑8 encoded update with a non‑ASCII character.
    // -----------------------------------------------------------------
    const beforeLen = md.messageLength;
    const ret2 = pool.update('é', 'utf8'); // 'é' is two bytes in UTF‑8.
    assert.strictEqual(ret2, md, 'update should still return the md object');
    assert.strictEqual(
      md.messageLength,
      beforeLen + 2,
      'messageLength should increase by 2 for the UTF‑8 character "é"'
    );

    done();
  });
});