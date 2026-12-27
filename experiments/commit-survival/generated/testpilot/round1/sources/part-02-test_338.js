let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[6].start', function(done) {
    // invoke the start method
    const md = node_forge.random.pools[6].start();

    // md should be an object
    assert.ok(md && typeof md === 'object', 'md should be an object');

    // messageLength must be initialised to 0
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // messageLengthSize must be a positive integer multiple of 4 (SHA‑256 uses 64 bits)
    assert.ok(
      Number.isInteger(md.messageLengthSize) &&
      md.messageLengthSize > 0 &&
      md.messageLengthSize % 4 === 0,
      'md.messageLengthSize should be a positive multiple of 4'
    );

    // fullMessageLength (and its alias messageLength64) should be an array of zeros
    const expectedArrayLength = md.messageLengthSize / 4;
    assert.ok(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    assert.strictEqual(md.fullMessageLength.length, expectedArrayLength,
      'md.fullMessageLength length should match messageLengthSize/4');
    assert.strictEqual(md.messageLength64, md.fullMessageLength,
      'md.messageLength64 should be the same reference as md.fullMessageLength');

    // each entry in the array must be zero
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `md.fullMessageLength[${i}] should be 0`);
    });

    done();
  });
});