let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random pool update increases entropy', function (done) {
    // Use the default global pool (index 0) – this is the one whose entropy is tracked.
    const pool = forge.random.getPool();

    // Record the initial entropy count (may be 0 or some value)
    const initialEntropy = pool.entropy || 0;

    // Update the pool with a known UTF‑8 string
    const testString = 'forge-test-string';
    pool.update(testString, 'utf8');

    // After the update the entropy count should have increased
    const updatedEntropy = pool.entropy || 0;
    assert(
      updatedEntropy > initialEntropy,
      `Entropy should increase after update (was ${initialEntropy}, now ${updatedEntropy})`
    );

    // Also verify that calling update with a Buffer (binary) works and does not throw
    const buffer = Buffer.from('binary-data');
    // node-forge expects a binary string for raw data; we convert the Buffer accordingly
    const binaryString = buffer.toString('binary');
    assert.doesNotThrow(() => {
      // 'binary' is the correct encoding name for raw binary data in node‑forge
      pool.update(binaryString, 'binary');
    }, 'Updating with raw binary data should not throw');

    done();
  });
});