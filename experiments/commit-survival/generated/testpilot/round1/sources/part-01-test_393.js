let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[19].start', function(done) {
    // invoke the start method
    let md = node_forge.random.pools[19].start();

    // -------------------------------------------------------------------------
    // Basic sanity checks – the object should look like a SHA‑256 message digest
    // -------------------------------------------------------------------------
    // messageLength should be reset to 0
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // fullMessageLength should be an array of zeros (or a number 0 in newer versions)
    const expectedLength = md.messageLengthSize / 4;
    if (Array.isArray(md.fullMessageLength)) {
      assert.strictEqual(md.fullMessageLength.length, expectedLength,
        `fullMessageLength should have length ${expectedLength}`);
      md.fullMessageLength.forEach((val, idx) => {
        assert.strictEqual(val, 0, `fullMessageLength[${idx}] should be 0`);
      });
    } else {
      // In some forge versions fullMessageLength is a single number
      assert.strictEqual(md.fullMessageLength, 0,
        'fullMessageLength should be 0 (numeric form)');
    }

    // -------------------------------------------------------------------------
    // Input buffer – the internal buffer may be called `_input` or `input`
    // -------------------------------------------------------------------------
    const inputBuf = md._input || md.input;
    assert.ok(inputBuf, 'input buffer should exist');

    // forge.util.createBuffer returns an object with a `length()` method,
    // but older versions expose the raw data via a `data` property.
    if (typeof inputBuf.length === 'function') {
      assert.strictEqual(inputBuf.length(), 0, 'input buffer should be empty');
    } else if (Array.isArray(inputBuf.data) || typeof inputBuf.data === 'string') {
      // `data` may be a string (binary) or an array of bytes.
      const dataLen = typeof inputBuf.data === 'string' ?
        inputBuf.data.length : inputBuf.data.length;
      assert.strictEqual(dataLen, 0, 'input buffer data should be empty');
    } else {
      // Fallback – if the buffer exposes a `byteLength` or `size` property.
      const len = inputBuf.byteLength || inputBuf.size || 0;
      assert.strictEqual(len, 0, 'input buffer should be empty (fallback)');
    }

    // -------------------------------------------------------------------------
    // Verify the initial SHA‑256 state constants
    // -------------------------------------------------------------------------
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
    assert.ok(md._state, '_state should exist');
    Object.keys(expectedState).forEach(key => {
      assert.strictEqual(md._state[key], expectedState[key],
        `${key} should be ${expectedState[key].toString(16)}`);
    });

    done();
  });
});