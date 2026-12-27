let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[7].update', function (done) {
    // Ensure the PRNG is started so that entropy pools are initialized.
    // This is required for the internal pool structures to be ready for updates.
    node_forge.random.start();

    // Grab the 8th entropy pool (index 7)
    let pool = node_forge.random.pools[7];

    // Determine the current amount of entropy stored in the pool.
    // Different versions of node‑forge expose this as either
    // `entropyLength` or as the length of the `entropy` array.
    let before = typeof pool.entropyLength === 'number'
      ? pool.entropyLength
      : (Array.isArray(pool.entropy) ? pool.entropy.length : 0);

    // Message to feed into the pool and its encoding.
    const msg = 'hello';
    const encoding = 'utf8';

    // Update the pool with the test message.
    pool.update(msg, encoding);

    // Determine the new amount of entropy after the update.
    let after = typeof pool.entropyLength === 'number'
      ? pool.entropyLength
      : (Array.isArray(pool.entropy) ? pool.entropy.length : 0);

    // The pool should have increased by the number of bytes we added.
    const expectedIncrease = Buffer.from(msg, encoding).length;
    assert.strictEqual(
      after,
      before + expectedIncrease,
      'Entropy length should increase by the number of bytes added'
    );

    // Clean up – stop the PRNG (optional, but good practice in tests).
    node_forge.random.stop();

    done();
  });
});