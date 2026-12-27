let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.random.pools[1].start', function(done) {
    // invoke the start method of the second random pool
    const md = node_forge.random.pools[1].start();

    // 1. The message length should be reset to zero
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0 after start');

    // 2. fullMessageLength (and its alias messageLength64) should be an array of zeros
    //    whose length equals md.messageLengthSize / 4
    const expectedArrayLength = md.messageLengthSize / 4;
    assert.strictEqual(
      Array.isArray(md.fullMessageLength),
      true,
      'md.fullMessageLength should be an array'
    );
    assert.strictEqual(
      md.fullMessageLength.length,
      expectedArrayLength,
      `md.fullMessageLength should have length ${expectedArrayLength}`
    );
    // every element must be zero
    md.fullMessageLength.forEach((val, idx) => {
      assert.strictEqual(val, 0, `md.fullMessageLength[${idx}] should be 0`);
    });

    // 3. The alias messageLength64 should reference the same array
    assert.strictEqual(
      md.messageLength64,
      md.fullMessageLength,
      'md.messageLength64 should be the same reference as md.fullMessageLength'
    );

    // 4. The internal buffer _input is created via forge.util.createBuffer()
    //    It is not exposed directly, but the md object should have a `start` method
    //    that can be called again without throwing – this indirectly confirms the
    //    internal state was correctly initialised.
    assert.doesNotThrow(() => {
      node_forge.random.pools[1].start();
    }, 'Calling start again should not throw');

    done();
  });
});