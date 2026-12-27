let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[9].start', function(done) {
    // invoke the start method – it should return a fresh message‑digest object
    const md = node_forge.random.pools[9].start();

    // the message length must be reset to zero
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // fullMessageLength (and its alias messageLength64) must be an array of zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    // The length of the array is derived from md.messageLengthSize (bytes / 4)
    // If the property is not present we fall back to a reasonable minimum (2)
    const expectedLength = md.messageLengthSize ? md.messageLengthSize / 4 : 2;
    assert.strictEqual(md.fullMessageLength.length, expectedLength,
      `fullMessageLength should have length ${expectedLength}`);

    // Every entry in the array should be zero
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // The alias should reference the same array
    assert.strictEqual(md.fullMessageLength, md.messageLength64,
      'messageLength64 should be the same array as fullMessageLength');

    // The internal buffer should be empty (length 0)
    // forge.util.createBuffer() returns an object with a `length()` method
    assert.strictEqual(md._input ? md._input.length() : md.input ? md.input.length() : 0,
      0, 'internal input buffer should be empty');

    done();
  });
});