let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[3].start', function(done) {
    // invoke the start method
    const md = node_forge.random.pools[3].start();

    // md should be an object
    assert.ok(md && typeof md === 'object');

    // messageLength should be reset to 0
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // fullMessageLength and messageLength64 should be arrays and identical
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert.ok(Array.isArray(md.messageLength64), 'messageLength64 should be an array');
    assert.deepStrictEqual(md.fullMessageLength, md.messageLength64,
      'fullMessageLength and messageLength64 should reference the same array');

    // All entries in fullMessageLength should be zero
    const allZero = md.fullMessageLength.every(v => v === 0);
    assert.ok(allZero, 'All entries in fullMessageLength should be 0');

    // If the implementation exposes messageLengthSize, verify it is a multiple of 4
    if (typeof md.messageLengthSize === 'number') {
      assert.strictEqual(md.messageLengthSize % 4, 0,
        'messageLengthSize should be a multiple of 4');
      // The length of the fullMessageLength array should match messageLengthSize/4
      assert.strictEqual(md.fullMessageLength.length, md.messageLengthSize / 4,
        'fullMessageLength length should equal messageLengthSize/4');
    }

    done();
  });
});