let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[31].start', function(done) {
    // Grab the 32nd entropy pool (index 31) and start it
    const pool = node_forge.random.pools[31];
    const md = pool.start();

    // 1. The message length should be reset to zero
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // 2. fullMessageLength must be an array of the correct size filled with zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    const expectedArrayLength = md.messageLengthSize / 4;
    assert.strictEqual(
      md.fullMessageLength.length,
      expectedArrayLength,
      `fullMessageLength should have length ${expectedArrayLength}`
    );
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // 3. The internal SHA‑256 state should be initialized to the SHA‑256 IV constants
    // (node-forge stores this in a private `_state` property)
    const state = md._state;
    assert.ok(state, '_state should exist');
    assert.strictEqual(state.h0, 0x6A09E667, 'h0 should be the SHA‑256 IV constant');
    assert.strictEqual(state.h1, 0xBB67AE85, 'h1 should be the SHA‑256 IV constant');
    assert.strictEqual(state.h2, 0x3C6EF372, 'h2 should be the SHA‑256 IV constant');
    assert.strictEqual(state.h3, 0xA54FF53A, 'h3 should be the SHA‑256 IV constant');
    assert.strictEqual(state.h4, 0x510E527F, 'h4 should be the SHA‑256 IV constant');
    assert.strictEqual(state.h5, 0x9B05688C, 'h5 should be the SHA‑256 IV constant');
    assert.strictEqual(state.h6, 0x1F83D9AB, 'h6 should be the SHA‑256 IV constant');
    assert.strictEqual(state.h7, 0x5BE0CD19, 'h7 should be the SHA‑256 IV constant');

    done();
  });
});