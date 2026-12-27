let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[17].update', function(done) {
    // Grab the specific entropy pool
    const pool = node_forge.random.pools[17];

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