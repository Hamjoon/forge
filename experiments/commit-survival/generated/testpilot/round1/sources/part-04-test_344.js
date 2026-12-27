let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[8].start', function(done) {
    // Grab the 9th random pool (index 8) and start it
    const pool = node_forge.random.pools[8];
    assert.ok(pool, 'random pool at index 8 should exist');

    const md = pool.start();

    // Verify basic initialization
    assert.strictEqual(md.messageLength, 0, 'messageLength should be reset to 0');

    // messageLengthSize should be a multiple of 4 (bytes per 32‑bit word)
    assert.ok(
      typeof md.messageLengthSize === 'number' && md.messageLengthSize % 4 === 0,
      'messageLengthSize should be a number divisible by 4'
    );

    const expectedArrayLength = md.messageLengthSize / 4;

    // fullMessageLength (and its alias messageLength64) should be an array of zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert.strictEqual(md.fullMessageLength.length, expectedArrayLength,
      `fullMessageLength should have length ${expectedArrayLength}`);

    md.fullMessageLength.forEach((val, idx) => {
      assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
    });

    // If the internal state is exposed (some builds expose it as _state), verify its constants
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
        assert.strictEqual(md._state[key], value, `${key} should be initialized correctly`);
      }
    }

    done();
  });
});