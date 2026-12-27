let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[3].start', function(done) {
    // invoke the start method on the 4th random pool (index 3)
    const md = node_forge.random.pools[3].start();

    // the method should return a message‑digest like object
    assert(md, 'start() should return an object');

    // messageLength must be reset to 0
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // fullMessageLength should be an array of zeros
    assert(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    // each entry must be 0
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `md.fullMessageLength[${i}] should be 0`);
    });

    // the length of the array should match messageLengthSize / 4 (if defined)
    if (typeof md.messageLengthSize === 'number') {
      const expectedLen = md.messageLengthSize / 4;
      assert.strictEqual(md.fullMessageLength.length, expectedLen,
        `md.fullMessageLength length should be ${expectedLen}`);
    }

    // an internal input buffer should be created and be empty
    assert(md._input, 'md._input should exist');
    // forge buffers expose a length() method
    assert.strictEqual(typeof md._input.length, 'function', 'md._input should have a length() method');
    assert.strictEqual(md._input.length(), 0, 'md._input should be empty');

    done();
  });
});