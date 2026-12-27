let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[6].start', function(done) {
    // invoke the start method on the 7th entropy pool (index 6)
    const md = node_forge.random.pools[6].start();

    // basic sanity checks on the returned message‑digest object
    assert.strictEqual(md.messageLength, 0, 'messageLength should be initialized to 0');

    // fullMessageLength should be an array of 2 32‑bit integers (64‑bit length)
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert.strictEqual(md.fullMessageLength.length, 2,
      'fullMessageLength should have length 2 (high/low 32‑bit words)');
    // all entries should be zero
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // _input should be a forge buffer
    assert.ok(md._input && typeof md._input === 'object', '_input should be a forge buffer');
    // the buffer should be empty initially
    assert.strictEqual(md._input.length(), 0, '_input buffer should be empty');

    // verify the initial state constants for SHA‑256
    const state = md._state;
    assert.strictEqual(state.h0, 0x6A09E667, 'h0 constant mismatch');
    assert.strictEqual(state.h1, 0xBB67AE85, 'h1 constant mismatch');
    assert.strictEqual(state.h2, 0x3C6EF372, 'h2 constant mismatch');
    assert.strictEqual(state.h3, 0xA54FF53A, 'h3 constant mismatch');
    assert.strictEqual(state.h4, 0x510E527F, 'h4 constant mismatch');
    assert.strictEqual(state.h5, 0x9B05688C, 'h5 constant mismatch');
    assert.strictEqual(state.h6, 0x1F83D9AB, 'h6 constant mismatch');
    assert.strictEqual(state.h7, 0x5BE0CD19, 'h7 constant mismatch');

    done();
  });
});