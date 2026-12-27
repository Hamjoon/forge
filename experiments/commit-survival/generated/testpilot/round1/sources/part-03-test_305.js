let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[5].start', function(done) {
    // Grab the pool and invoke start()
    const pool = node_forge.random.pools[5];
    const md = pool.start();

    // The start function should initialise messageLength to 0
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0 after start');

    // fullMessageLength should be an array of zeros whose length is
    // md.messageLengthSize / 4 (the number of 32‑bit words)
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    const expectedLen = md.messageLengthSize / 4;
    assert.strictEqual(md.fullMessageLength.length, expectedLen,
      `fullMessageLength should have length ${expectedLen}`);

    // Every entry in the array should be 0
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // Calling start() again should reset the state (new array instance)
    const md2 = pool.start();
    assert.notStrictEqual(md.fullMessageLength, md2.fullMessageLength,
      'fullMessageLength should be a new array after a second start');
    assert.strictEqual(md2.messageLength, 0, 'messageLength should be reset to 0 on second start');

    done();
  });
});