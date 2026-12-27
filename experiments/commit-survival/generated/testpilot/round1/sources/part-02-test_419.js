let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[22].start', function(done) {
    // Grab the 23rd random pool (index 22) and start it
    const pool = node_forge.random.pools[22];
    assert.ok(pool, 'random pool at index 22 should exist');

    const md = pool.start();

    // 1. Basic properties should be initialized
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0 after start');

    // 2. fullMessageLength should be an array of zeros of the correct size
    const expectedArrayLength = md.messageLengthSize / 4;
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert.strictEqual(md.fullMessageLength.length, expectedArrayLength,
      `fullMessageLength should have length ${expectedArrayLength}`);
    md.fullMessageLength.forEach((val, idx) => {
      assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
    });

    // 3. _input should be a forge buffer (empty at start) – guard against
    //    implementations where the internal buffer is not exposed.
    if (md._input) {
      assert.strictEqual(typeof md._input, 'object', '_input should be an object');
      // forge buffers expose a `length` property
      assert.strictEqual(md._input.length, 0, '_input buffer should be empty');
    } else {
      // If the internal buffer is not exposed, ensure the digest can still
      // accept data without throwing.
      assert.doesNotThrow(() => md.update(''), 'md.update should be callable even if _input is not exposed');
    }

    // 4. _state should contain the SHA‑256 initial hash values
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
    assert.ok(md._state, '_state should be defined');
    Object.keys(expectedState).forEach(key => {
      assert.strictEqual(md._state[key], expectedState[key],
        `_state.${key} should be ${expectedState[key].toString(16)}`);
    });

    // If we reach this point, the start method behaved as expected
    done();
  });
});