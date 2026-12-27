let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.sha256.create()', function(done) {
    // invoke the SHA‑256 create method (the object that the test expects)
    const md = node_forge.md.sha256.create();

    // basic sanity checks
    assert.ok(md, 'create() should return an object');

    // message length should be zero
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // fullMessageLength should be an array of the correct size
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    // md.messageLengthSize is defined on the md object; ensure it exists
    assert.ok(typeof md.messageLengthSize === 'number', 'messageLengthSize should be a number');
    const expectedLength = md.messageLengthSize / 4;
    assert.strictEqual(md.fullMessageLength.length, expectedLength,
      `fullMessageLength should have length ${expectedLength}`);

    // _input should be a forge buffer with zero length
    assert.ok(md._input, '_input should exist');
    // forge buffers expose a length() method
    assert.strictEqual(typeof md._input.length, 'function', '_input should have a length() method');
    assert.strictEqual(md._input.length(), 0, '_input buffer should be empty');

    // _state should contain the initial SHA‑256 constants
    const state = md._state;
    assert.ok(state, '_state should exist');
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
    for (const [key, value] of Object.entries(expectedState)) {
      assert.strictEqual(state[key], value, `${key} should be initialized correctly`);
    }

    done();
  });
});