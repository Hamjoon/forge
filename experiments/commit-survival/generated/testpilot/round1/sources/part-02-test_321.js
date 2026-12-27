let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[2].start', function(done) {
    // Grab the third random pool (index 2) and start it
    const pool = node_forge.random.pools[2];
    // The start method should return a message‑digest like object (md)
    const md = pool.start();

    // Verify that the returned object has the expected initial state
    assert.strictEqual(md.messageLength, 0, 'messageLength should be initialised to 0');

    // fullMessageLength should be an array whose length matches messageLengthSize/4
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert.ok(md.fullMessageLength.length > 0, 'fullMessageLength array should not be empty');

    // messageLengthSize is defined by the underlying hash implementation (e.g., SHA‑256 = 64)
    assert.ok(typeof md.messageLengthSize === 'number' && md.messageLengthSize > 0,
      'messageLengthSize should be a positive number');

    // It must be a multiple of 4, because the code pushes one 32‑bit integer per 4 bytes
    assert.strictEqual(md.messageLengthSize % 4, 0,
      'messageLengthSize should be divisible by 4');

    // The length of fullMessageLength must equal messageLengthSize / 4
    assert.strictEqual(md.fullMessageLength.length, md.messageLengthSize / 4,
      'fullMessageLength length should match messageLengthSize / 4');

    done();
  });
});