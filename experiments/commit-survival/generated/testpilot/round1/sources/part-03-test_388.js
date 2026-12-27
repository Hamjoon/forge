let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node_forge.random.pools[21].start', function(done) {
    // invoke the start method
    const md = node_forge.random.pools[21].start();

    // 1. Verify that the message length is reset to zero
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // 2. Verify that fullMessageLength is an array of the correct size
    assert.ok(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    const expectedLength = md.messageLengthSize / 4;
    assert.strictEqual(md.fullMessageLength.length, expectedLength,
      `md.fullMessageLength should have length ${expectedLength}`);

    // 3. Verify that every entry in fullMessageLength is zero
    md.fullMessageLength.forEach((value, index) => {
      assert.strictEqual(value, 0, `md.fullMessageLength[${index}] should be 0`);
    });

    done();
  });
});