let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // <-- use the proper variable name

describe('test node_forge', function() {
  it('test node-forge.prng.create', function(done) {
    // Create a PRNG instance using the built‑in plugin.
    // `forge.prng.create()` takes no arguments – it returns a ready‑to‑use PRNG.
    const prng = forge.prng.create();

    // The PRNG should start with zero reseeds.
    assert.strictEqual(prng.reseeds, 0);

    // Add some deterministic entropy and verify that it reaches the first pool.
    const entropy = 'testentropy';
    prng.collect(entropy);
    // After collecting, the first pool's messageLength should be > 0.
    assert(prng.pools[0].messageLength > 0, 'entropy not added to pool');

    // Synchronous generation – should return the requested number of bytes.
    const syncBytes = prng.generateSync(16);
    assert.strictEqual(typeof syncBytes, 'string');
    assert.strictEqual(syncBytes.length, 16);

    // Asynchronous generation – also should return the correct number of bytes.
    prng.generate(16, function(err, asyncBytes) {
      assert.ifError(err);
      assert.strictEqual(typeof asyncBytes, 'string');
      assert.strictEqual(asyncBytes.length, 16);
      done();
    });
  });
});