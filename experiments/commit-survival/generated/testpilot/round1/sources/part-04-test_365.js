let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[12].start', function(done) {
    // Get the 13th random pool (index 12) and start it
    const pool = node_forge.random.pools[12];
    const md = pool.start();

    // The message length should be reset to 0
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // fullMessageLength should be an array of zeros with the correct length
    assert.ok(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `md.fullMessageLength[${i}] should be 0`);
    });

    // In forge the internal buffer is stored in `input` (not `_input`)
    assert.ok(md.input && typeof md.input === 'object', 'md.input should exist and be an object');

    // _state should contain the initial SHA‑256 hash values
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
      assert.strictEqual(md._state[key], value, `md._state.${key} should be ${value}`);
    }

    done();
  });
});