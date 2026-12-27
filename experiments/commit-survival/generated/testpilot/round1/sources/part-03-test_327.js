let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[9].start', function(done) {
    // invoke the start method on the 10th random pool
    const md = node_forge.random.pools[9].start();

    // md.messageLength should be reset to 0
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // md.fullMessageLength (and md.messageLength64) should be an array of zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');

    // The length of the array should be messageLengthSize / 4
    const expectedLength = md.messageLengthSize / 4;
    assert.strictEqual(md.fullMessageLength.length, expectedLength,
      `md.fullMessageLength should have length ${expectedLength}`);

    // Every entry in the array should be 0
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `md.fullMessageLength[${i}] should be 0`);
    });

    // md.messageLength64 should reference the same array as md.fullMessageLength
    assert.strictEqual(md.messageLength64, md.fullMessageLength,
      'md.messageLength64 should be the same reference as md.fullMessageLength');

    done();
  });
});