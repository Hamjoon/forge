let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test forge.random.pools[0].update adds entropy', function (done) {
    // Grab the first entropy pool (index 0 is always present)
    const pool = forge.random.pools[0];

    // Record the initial amount of seed data (if any)
    const initialSeedLength = pool.seed ? pool.seed.length : 0;

    // Feed known data into the pool.
    // Use a Buffer (binary data) – this works reliably with forge's update method.
    pool.update(Buffer.from('test-message'));

    // Record the new amount of seed data
    const newSeedLength = pool.seed ? pool.seed.length : 0;

    // The pool should have accumulated more entropy after the update
    assert(
      newSeedLength > initialSeedLength,
      `Expected seed length to increase after update (was ${initialSeedLength}, now ${newSeedLength})`
    );

    done();
  });
});