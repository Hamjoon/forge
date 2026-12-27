let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[29].start', function(done) {
    // invoke the start method
    const md = node_forge.random.pools[29].start();

    // check that the message length is reset
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // check that fullMessageLength is an array of zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // check that the internal buffer was created (or at least defined)
    // In newer node‑forge versions the buffer may be null until data is added,
    // so we only assert that the property exists and, if present, is an object.
    assert.ok(' _input' in md, '_input property should exist on the digest object');
    if (md._input !== null && md._input !== undefined) {
      assert.strictEqual(typeof md._input, 'object', '_input should be an object when defined');
    }

    // check that the initial state constants are set correctly
    const expectedState = {
      h0: 0x6A09E667,
      h1: 0xBB67AE85,
      h2: 0x3C6EF372,
      h3: 0xA54FF53A,
      h4: 0x510E527F,
      h5: 0x9B05688C,
      h6: 0x1F83D9AB,
      h7: 0x5BE0CD19
    };
    assert.deepStrictEqual(md._state, expectedState, 'initial state constants should match');

    done();
  });
});