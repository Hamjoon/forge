let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[12].start', function(done) {
    // invoke the start method
    const md = node_forge.random.pools[12].start();

    // 1. messageLength should be reset to 0
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // 2. fullMessageLength and messageLength64 should reference the same array
    assert.strictEqual(md.fullMessageLength, md.messageLength64,
      'fullMessageLength and messageLength64 should be the same reference');

    // 3. fullMessageLength should be an array of zeros of the correct length
    //    length = messageLengthSize / 4 (messageLengthSize is in bits)
    const expectedLength = md.messageLengthSize / 4;
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert.strictEqual(md.fullMessageLength.length, expectedLength,
      `fullMessageLength should have length ${expectedLength}`);

    md.fullMessageLength.forEach((val, idx) => {
      assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
    });

    // 4. The internal state (if exposed) should be initialized to SHA‑256 constants
    //    Some builds expose the state as md._state; guard against it being undefined.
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
      assert.deepStrictEqual(md._state, expectedState, 'initial state should match SHA‑256 constants');
    }

    done();
  });
});