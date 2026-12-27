let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[14].start', function(done) {
    // invoke the start method
    const md = node_forge.random.pools[14].start();

    // basic sanity checks
    assert(md, 'start() should return an object');

    // messageLength should be reset to 0
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // fullMessageLength should be an array of zeros
    assert(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    // messageLengthSize is defined on the md object; compute expected length
    const expectedInt32s = md.messageLengthSize / 4;
    assert.strictEqual(md.fullMessageLength.length, expectedInt32s,
      `md.fullMessageLength should have length ${expectedInt32s}`);

    // each entry should be zero
    for (let i = 0; i < md.fullMessageLength.length; ++i) {
      assert.strictEqual(md.fullMessageLength[i], 0,
        `md.fullMessageLength[${i}] should be 0`);
    }

    // md.fullMessageLength64 should be the same reference as md.fullMessageLength,
    // but only if the implementation actually provides that property.
    if (md.fullMessageLength64 !== undefined) {
      assert.strictEqual(md.fullMessageLength64, md.fullMessageLength,
        'md.fullMessageLength64 should reference the same array as md.fullMessageLength');
    }

    // Ensure the internal state values are set (they are not exposed directly,
    // but the start function returns the md object which should contain the state
    // under the property `_state` if the implementation exposes it; otherwise we
    // just verify that the md object has the expected properties.)
    if (md._state) {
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
        assert.strictEqual(md._state[key], value,
          `md._state.${key} should be ${value.toString(16)}`);
      }
    }

    done();
  });
});