let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.random.pools[26].start', function(done) {
    // Obtain the message‑digest object from the entropy pool
    const md = node_forge.random.pools[26].start();

    // 1. Basic properties should be initialized
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // 2. fullMessageLength must be an array of the correct size
    // For SHA‑256 the length size is 8 bytes → 2 32‑bit words
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    // The size is derived from md.messageLengthSize / 4
    const expectedInt32s = md.messageLengthSize / 4;
    assert.strictEqual(md.fullMessageLength.length, expectedInt32s,
      `fullMessageLength should have ${expectedInt32s} entries`);

    // 3. The internal state should be set to the SHA‑256 initial constants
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
    assert.deepStrictEqual(md._state, expectedState, 'initial state constants should match SHA‑256');

    // 4. The input buffer should be a forge buffer instance
    assert.ok(md._input && typeof md._input === 'object' && typeof md._input.length === 'number',
      'md._input should be a forge buffer');

    done();
  });
});