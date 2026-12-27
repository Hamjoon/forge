let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[13].update', function (done) {
    // Get the specific entropy pool
    const pool = node_forge.random.pools[13];
    // Verify the pool object exists
    assert(pool, 'Pool 13 should exist');

    // Helper to get the current entropy count (defaults to 0 if missing)
    const getEntropy = () => typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Record the entropy count before the update
    const before = getEntropy();

    // -----------------------------------------------------------------
    // NOTE:
    // `pool.update` expects a *binary* string (or a Uint8Array).  Passing a
    // JavaScript string together with an encoding argument does not work
    // reliably in recent versions of node‑forge, so we explicitly encode the
    // data to a binary string first.
    // -----------------------------------------------------------------
    const utf8Bytes = node_forge.util.encodeUtf8('hello world');
    pool.update(utf8Bytes);               // no encoding argument needed

    // Record the entropy count after the update
    const after = getEntropy();

    // The entropy count should have increased
    assert(
      after > before,
      `Entropy should increase after update (before=${before}, after=${after})`
    );

    // Additional sanity check: update with raw binary data should not throw.
    // We again provide a binary string (raw bytes) directly.
    const rawBytes = '\x00\x01\x02';       // binary string representing raw data
    pool.update(rawBytes);

    done();
  });
});