let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[5].start', function(done) {
    // Invoke the start method on the 6th random pool (index 5)
    const md = node_forge.random.pools[5].start();

    // The returned object should be defined and be an object
    assert.ok(md && typeof md === 'object');

    // The message length must be reset to zero
    assert.strictEqual(md.messageLength, 0);

    // fullMessageLength should be an array (used for 64‑bit length tracking)
    assert.ok(Array.isArray(md.fullMessageLength));

    // The compatibility property should reference the same array
    assert.strictEqual(md.fullMessageLength, md.messageLength64);

    // If the pool defines a messageLengthSize, verify the array length matches it
    if (typeof md.messageLengthSize === 'number') {
      const expectedLength = md.messageLengthSize / 4;
      assert.strictEqual(md.fullMessageLength.length, expectedLength,
        `fullMessageLength should have ${expectedLength} elements`);
      // All entries should be initialised to zero
      md.fullMessageLength.forEach((v, i) => {
        assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
      });
    }

    done();
  });
});