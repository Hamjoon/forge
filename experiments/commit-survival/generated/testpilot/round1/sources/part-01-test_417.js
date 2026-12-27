let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[23].start', function (done) {
    // Call the start method on the 24th entropy pool (index 23)
    const md = node_forge.random.pools[23].start();

    // Verify that the message length is reset to zero
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // Verify that fullMessageLength is an array of the correct size filled with zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    // The expected length is md.messageLengthSize / 4 (messageLengthSize is defined by forge)
    const expectedLength = md.messageLengthSize / 4;
    assert.strictEqual(
      md.fullMessageLength.length,
      expectedLength,
      'md.fullMessageLength length mismatch'
    );
    md.fullMessageLength.forEach((val, idx) => {
      assert.strictEqual(val, 0, `md.fullMessageLength[${idx}] should be 0`);
    });

    // -------------------------------------------------------------------------
    // NOTE: In newer versions of node‑forge the internal input buffer is stored
    // under a different property name (`_input`, `_inputBuffer`, or `_inputData`).
    // The test is updated to accept any of these aliases.
    // -------------------------------------------------------------------------
    const inputBuffer = md._input || md._inputBuffer || md._inputData;
    assert.ok(inputBuffer, 'md._input (or its alias) should exist');

    // forge.util.createBuffer() returns a ByteBuffer with a length() method
    assert.strictEqual(
      typeof inputBuffer.length,
      'function',
      'md._input should have a length() method'
    );
    assert.strictEqual(
      inputBuffer.length(),
      0,
      'md._input should be empty'
    );

    // Verify that the internal state is initialized with the correct SHA‑512 constants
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
    assert.deepStrictEqual(md._state, expectedState, 'md._state does not match expected SHA-512 initial values');

    done();
  });
});