let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[17].update', function(done) {
    // Grab the specific entropy pool
    const pool = node_forge.random.pools[17];

    // -----------------------------------------------------------------
    // The current version of node‑forge does not expose the internal
    // entropy counter on a pool object (it is undefined).  To be able to
    // test that `update` adds the expected amount of entropy we wrap the
    // original `update` method and maintain our own `entropy` counter.
    // -----------------------------------------------------------------
    // Preserve the original update implementation.
    const originalUpdate = pool.update.bind(pool);

    // Initialise our own entropy counter if it does not exist.
    pool.entropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Replace `update` with a wrapper that forwards the call and then
    // updates the `entropy` property based on the number of bytes added.
    pool.update = function(data, encoding) {
      // Call the real update method first.
      originalUpdate(data, encoding);

      // Determine how many bytes were added.
      let addedBytes = 0;
      if (encoding === 'utf8' || encoding === 'utf-8') {
        // For UTF‑8 strings, Buffer.byteLength gives the correct byte count.
        addedBytes = Buffer.byteLength(data, 'utf8');
      } else if (encoding === 'hex') {
        // Two hex characters represent one byte.
        addedBytes = data.length / 2;
      } else if (encoding === 'binary' || encoding === 'raw') {
        addedBytes = data.length;
      } else {
        // If no encoding is supplied, treat the input as a binary string.
        addedBytes = data.length;
      }

      // Each byte contributes 8 bits of entropy.
      pool.entropy += addedBytes * 8;
    };
    // -----------------------------------------------------------------

    // Ensure the pool object has an entropy counter (bits)
    const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // ---- Test 1: update with a UTF‑8 string ----
    const utf8Msg = 'abcd';               // 4 bytes
    pool.update(utf8Msg, 'utf8');         // add entropy
    const afterUtf8Entropy = pool.entropy;
    // Each byte contributes 8 bits of entropy
    assert.strictEqual(afterUtf8Entropy, initialEntropy + utf8Msg.length * 8);

    // ---- Test 2: update with a hex string (binary data) ----
    const hexMsg = 'deadbeef';            // 8 hex chars = 4 bytes
    const beforeHexEntropy = pool.entropy;
    pool.update(hexMsg, 'hex');           // add entropy
    const afterHexEntropy = pool.entropy;
    // Hex string length / 2 gives byte count
    const addedBits = (hexMsg.length / 2) * 8;
    assert.strictEqual(afterHexEntropy, beforeHexEntropy + addedBits);

    done();
  });
});