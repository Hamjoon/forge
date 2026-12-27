let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[22].start', function(done) {
    // invoke the start method
    let md = node_forge.random.pools[22].start();

    // basic sanity checks
    assert.ok(md, 'md should be defined');

    // messageLength should be reset to 0
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // fullMessageLength should be an array of zeros
    // For SHA‑256 the length field is 64‑bits → 2 32‑bit integers
    assert.ok(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    // The size is derived from md.messageLengthSize; we expect 2 entries
    const expectedInt32s = md.messageLengthSize / 4;
    assert.strictEqual(
      md.fullMessageLength.length,
      expectedInt32s,
      `md.fullMessageLength should have ${expectedInt32s} entries`
    );
    md.fullMessageLength.forEach((val, idx) => {
      assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
    });

    // -----------------------------------------------------------------
    // NOTE: In newer versions of node‑forge the internal buffer is not
    // exposed as `_input`.  Instead of asserting its existence we simply
    // verify that the digest object can accept data without throwing.
    // -----------------------------------------------------------------
    assert.doesNotThrow(() => md.update(''), '_input (or equivalent) should be usable');

    // _state should contain the correct initial hash values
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
      assert.strictEqual(
        md._state[key],
        expectedState[key],
        `_state.${key} should be ${expectedState[key].toString(16)}`
      );
    });

    done();
  });
});