let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[19].start', function(done) {
    // invoke the start method
    const md = node_forge.random.pools[19].start();

    // 1. message length should be reset to 0
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // 2. fullMessageLength should be an array of zeros with the correct length
    const expectedArrayLength = md.messageLengthSize / 4;
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert.strictEqual(md.fullMessageLength.length, expectedArrayLength,
      `fullMessageLength length should be ${expectedArrayLength}`);
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // 3. internal state should be initialized to the SHA‑256 initial hash values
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
    assert.deepStrictEqual(md._state, expectedState, 'internal state does not match expected values');

    // 4. _input should be a forge buffer (has getBytes method)
    assert.ok(md._input && typeof md._input.getBytes === 'function',
      '_input should be a forge buffer with a getBytes method');

    done();
  });
});