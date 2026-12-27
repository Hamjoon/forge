let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[26].start', function (done) {
    // Obtain the message‑digest object from the entropy pool
    const md = node_forge.random.pools[26].start();

    // 1. Basic properties should be initialized
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // 2. fullMessageLength must be an array of the correct size
    // For SHA‑256 the length size is 8 bytes → 2 32‑bit words
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    // The size is derived from md.messageLengthSize / 4
    const expectedInt32s = md.messageLengthSize / 4;
    assert.strictEqual(
      md.fullMessageLength.length,
      expectedInt32s,
      `fullMessageLength should have ${expectedInt32s} entries`
    );

    // 3. The internal state should be set to the SHA‑256 initial constants
    // In forge the state is stored as an array of 8 32‑bit words.
    const expectedStateArray = [
      0x6A09E667,
      0xBB67AE85,
      0x3C6EF372,
      0xA54FF53A,
      0x510E527F,
      0x9B05688C,
      0x1F83D9AB,
      0x5BE0CD19,
    ];

    // Guard against the implementation exposing the state as an object or an array.
    let actualStateArray;
    if (Array.isArray(md._state)) {
      actualStateArray = md._state;
    } else if (md._state && typeof md._state === 'object') {
      // Convert possible object form {h0:...,h1:..., …} to an array.
      actualStateArray = [
        md._state.h0,
        md._state.h1,
        md._state.h2,
        md._state.h3,
        md._state.h4,
        md._state.h5,
        md._state.h6,
        md._state.h7,
      ];
    }

    assert.ok(
      Array.isArray(actualStateArray) && actualStateArray.length === 8,
      'md._state should be an array of 8 32‑bit words'
    );
    assert.deepStrictEqual(
      actualStateArray,
      expectedStateArray,
      'initial state constants should match SHA‑256'
    );

    // 4. The input buffer should be a forge buffer instance
    assert.ok(
      md._input && typeof md._input === 'object' && typeof md._input.length === 'number',
      'md._input should be a forge buffer'
    );

    done();
  });
});