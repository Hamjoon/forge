let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[15].update', function (done) {
    // Grab the 16th random pool (index 15)
    const pool = node_forge.random.pools[15];
    assert(pool, 'Random pool at index 15 should exist');

    // --- Test 1: simple ASCII string ---
    // If the pool's md object hasn't been created yet, treat its length as 0
    const initialLen = (pool.md && typeof pool.md.messageLength === 'number')
      ? pool.md.messageLength
      : 0;

    const asciiMsg = 'abcd'; // 4 bytes in UTF‑8
    const returnedMd1 = pool.update(asciiMsg, 'utf8');

    // The function should return the same md object used internally
    assert.strictEqual(returnedMd1, pool.md, 'Returned md should be the pool\'s md object');

    // Message length should have increased by 4
    assert.strictEqual(
      returnedMd1.messageLength,
      initialLen + 4,
      'Message length should increase by 4 for ASCII input'
    );

    // --- Test 2: non‑ASCII character (UTF‑8 multi‑byte) ---
    const beforeNonAscii = returnedMd1.messageLength;
    const nonAsciiMsg = 'é'; // U+00E9, encoded as two UTF‑8 bytes (0xC3 0xA9)
    const returnedMd2 = pool.update(nonAsciiMsg, 'utf8');

    // Message length should have increased by 2 bytes
    assert.strictEqual(
      returnedMd2.messageLength,
      beforeNonAscii + 2,
      'Message length should increase by 2 for a UTF‑8 encoded non‑ASCII character'
    );

    done();
  });
});