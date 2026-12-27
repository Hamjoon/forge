let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[28].start', function(done) {
    // Get the specific entropy pool
    const pool = node_forge.random.pools[28];
    // Ensure the pool exists and has a start method
    assert.ok(pool, 'Pool 28 should exist');
    assert.strictEqual(typeof pool.start, 'function', 'Pool should have a start method');

    // Call start and capture the returned md object
    const md = pool.start();

    // Verify basic initialization properties
    assert.strictEqual(md.messageLength, 0, 'messageLength should be reset to 0');

    // fullMessageLength and messageLength64 should reference the same array
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert.ok(Array.isArray(md.messageLength64), 'messageLength64 should be an array');
    assert.strictEqual(md.fullMessageLength, md.messageLength64, 'fullMessageLength and messageLength64 should be the same reference');

    // The array should be filled with zeros
    md.fullMessageLength.forEach((val, idx) => {
      assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
    });

    // If the pool defines messageLengthSize, ensure the array length matches it / 4
    if (typeof pool.messageLengthSize === 'number') {
      const expectedLength = pool.messageLengthSize / 4;
      assert.strictEqual(md.fullMessageLength.length, expectedLength,
        `fullMessageLength length should be ${expectedLength}`);
    } else {
      // Otherwise just ensure the array is non‑empty
      assert.ok(md.fullMessageLength.length > 0, 'fullMessageLength should contain at least one element');
    }

    done();
  });
});