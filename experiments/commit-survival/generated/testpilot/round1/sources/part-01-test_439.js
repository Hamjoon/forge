let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[27].start', function(done) {
    // Invoke the start method on the 28th random pool (index 27)
    const md = node_forge.random.pools[27].start();

    // Verify that the message length counters are reset
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // Verify that fullMessageLength and messageLength64 reference the same array
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert.ok(Array.isArray(md.messageLength64), 'messageLength64 should be an array');
    assert.strictEqual(md.fullMessageLength, md.messageLength64,
      'fullMessageLength and messageLength64 should be the same array');

    // Verify that the array length matches the expected size (messageLengthSize / 4)
    const expectedLength = md.messageLengthSize / 4;
    assert.strictEqual(md.fullMessageLength.length, expectedLength,
      `fullMessageLength should have length ${expectedLength}`);

    // Verify that all entries in the length array are zero-initialized
    md.fullMessageLength.forEach((value, index) => {
      assert.strictEqual(value, 0, `fullMessageLength[${index}] should be 0`);
    });

    done();
  });
});