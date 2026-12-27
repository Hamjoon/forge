let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[10].update', function(done) {
    // Grab the 11th random pool (index 10)
    const pool = node_forge.random.pools[10];

    // Ensure the pool has the expected properties
    assert(pool && typeof pool.update === 'function', 'Pool or update method missing');
    assert(pool.md && typeof pool.md.messageLength === 'number', 'MD object missing');

    // Record the initial state
    const initialMsgLen = pool.md.messageLength;
    const initialFullMsgLen = pool.md.fullMessageLength.slice(); // copy array

    // Test UTF-8 encoding handling
    const testStr = 'abc'; // 3 bytes in UTF-8
    const retMd = pool.update(testStr, 'utf8');

    // The update method should return the same md object
    assert.strictEqual(retMd, pool.md, 'Returned md object should be the pool\'s md');

    // Message length should have increased by 3
    assert.strictEqual(pool.md.messageLength, initialMsgLen + 3,
      'Message length should increase by the number of UTF-8 bytes');

    // Verify that fullMessageLength reflects the same increase (mod 2^32)
    // The last element of fullMessageLength holds the low 32‑bits of the length.
    const low32Mask = 0xFFFFFFFF;
    const expectedLow = (initialFullMsgLen[initialFullMsgLen.length - 1] + 3) & low32Mask;
    const actualLow = pool.md.fullMessageLength[pool.md.fullMessageLength.length - 1] & low32Mask;
    assert.strictEqual(actualLow, expectedLow,
      'fullMessageLength low 32‑bits should reflect the added bytes');

    // Test that calling update without specifying encoding does NOT re‑encode
    const beforeLen2 = pool.md.messageLength;
    const binaryStr = String.fromCharCode(0xFF, 0x00, 0x7F); // raw binary string, 3 bytes
    pool.update(binaryStr); // no encoding argument

    // Length should increase by 3 again
    assert.strictEqual(pool.md.messageLength, beforeLen2 + 3,
      'Message length should increase by raw binary string length when no encoding is given');

    done();
  });
});