let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[3].start', function(done) {
    // invoke the start method on the 4th random pool (index 3)
    const md = node_forge.random.pools[3].start();

    // the method should return a message‑digest like object
    assert(md, 'start() should return an object');

    // messageLength must be reset to 0
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // fullMessageLength should be an array of zeros
    assert(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    // each entry must be 0
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `md.fullMessageLength[${i}] should be 0`);
    });

    // the length of the array should match messageLengthSize / 4 (if defined)
    if (typeof md.messageLengthSize === 'number') {
      const expectedLen = md.messageLengthSize / 4;
      assert.strictEqual(md.fullMessageLength.length, expectedLen,
        `md.fullMessageLength length should be ${expectedLen}`);
    }

    // -----------------------------------------------------------------
    // Compatibility shim for different forge versions:
    // Older versions expose the internal buffer as `_input`,
    // newer ones may use `_inputBuffer` or `_inputBytes`.
    // Grab whichever exists.
    // -----------------------------------------------------------------
    const internalInput = md._input ||
                          md._inputBuffer ||
                          md._inputBytes ||
                          null;

    assert(internalInput, 'md internal input buffer should exist');

    // forge buffers expose a length() method (or a numeric length property)
    if (typeof internalInput.length === 'function') {
      assert.strictEqual(internalInput.length(), 0,
        'md internal input buffer should be empty');
    } else if (typeof internalInput.length === 'number') {
      assert.strictEqual(internalInput.length, 0,
        'md internal input buffer should be empty');
    } else {
      // If the buffer object is something else, fall back to checking its
      // byteLength or size if available.
      const size = internalInput.byteLength ||
                   internalInput.size ||
                   internalInput.length || 0;
      assert.strictEqual(size, 0,
        'md internal input buffer should be empty');
    }

    done();
  });
});