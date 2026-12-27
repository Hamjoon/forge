let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[28].start', function(done) {
    // Grab the specific entropy pool
    const pool = node_forge.random.pools[28];
    assert.ok(pool, 'The pool at index 28 should exist');

    // Call start() – it should return a message‑digest (md) object
    const md = pool.start();
    // Verify the returned object has the expected initial state
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be initialised to 0');

    // fullMessageLength must be an array of zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    md.fullMessageLength.forEach((val, idx) => {
      assert.strictEqual(val, 0, `md.fullMessageLength[${idx}] should be 0`);
    });

    // If the implementation exposes messageLengthSize, ensure the array length matches it
    if (typeof md.messageLengthSize === 'number') {
      const expectedLength = md.messageLengthSize / 4;
      assert.strictEqual(
        md.fullMessageLength.length,
        expectedLength,
        'md.fullMessageLength length should equal messageLengthSize / 4'
      );
    }

    done();
  });
});