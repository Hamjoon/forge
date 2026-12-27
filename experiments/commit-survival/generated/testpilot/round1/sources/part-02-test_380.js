let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[14].start', function(done) {
    // Grab the 15th entropy pool (index 14)
    const pool = node_forge.random.pools[14];

    // Verify the start method exists
    assert.strictEqual(typeof pool.start, 'function', 'pool.start should be a function');

    // Call start and capture the returned message‑digest object
    const md = pool.start();

    // The digest should have a zeroed message length
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // messageLengthSize should be a number (bytes) and divisible by 4
    assert.ok(typeof md.messageLengthSize === 'number', 'md.messageLengthSize should be a number');
    assert.strictEqual(md.messageLengthSize % 4, 0, 'md.messageLengthSize should be divisible by 4');

    // fullMessageLength (and its alias messageLength64) should be an array of zeros
    const expectedArrayLength = md.messageLengthSize / 4;
    assert.ok(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    assert.strictEqual(md.fullMessageLength.length, expectedArrayLength,
      `md.fullMessageLength should have length ${expectedArrayLength}`);

    // Ensure the alias points to the same array
    assert.strictEqual(md.fullMessageLength, md.messageLength64,
      'md.fullMessageLength and md.messageLength64 should reference the same array');

    // Verify each element is zero
    md.fullMessageLength.forEach((val, idx) => {
      assert.strictEqual(val, 0, `md.fullMessageLength[${idx}] should be 0`);
    });

    done();
  });
});