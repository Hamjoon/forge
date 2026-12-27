let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node_forge.random.pools[4].start', function(done) {
    // invoke the start method
    const md = node_forge.random.pools[4].start();

    // md.messageLength should be reset to 0
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // md.fullMessageLength (and md.messageLength64) should be an array of zeros
    // length is determined by md.messageLengthSize / 4
    const expectedLength = md.messageLengthSize / 4;
    assert(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert.strictEqual(md.fullMessageLength.length, expectedLength,
      `fullMessageLength should have length ${expectedLength}`);

    // each entry should be zero
    md.fullMessageLength.forEach((val, idx) => {
      assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
    });

    // md.fullMessageLength and md.messageLength64 should reference the same array
    assert.strictEqual(md.fullMessageLength, md.messageLength64,
      'fullMessageLength and messageLength64 should be the same reference');

    done();
  });
});