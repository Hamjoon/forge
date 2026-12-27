let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[0].update', function(done) {
    // Grab the first random pool (index 0) – the default forge instance only
    // creates a few pools (usually 3), so using index 9 would be out of range.
    const pool = forge.random.pools[0];

    // Ensure the pool has the expected properties
    assert(pool.md, 'Pool should have an md property');
    assert(pool._input, 'Pool should have an _input property');

    // Record the initial state
    const initialMessageLength = typeof pool.md.messageLength === 'number'
      ? pool.md.messageLength
      : 0;
    const initialInputLength = typeof pool._input.length === 'function'
      ? pool._input.length()
      : 0;

    // Message to feed into the pool
    const msg = 'abcd'; // 4 bytes in UTF‑8
    const encoding = 'utf8';

    // Call update and capture the returned md object
    const returnedMd = pool.update(msg, encoding);

    // The function should return the same md object stored on the pool
    assert.strictEqual(
      returnedMd,
      pool.md,
      "update should return the pool's md object"
    );

    // Verify that the message length was increased by the length of the UTF‑8 encoded message
    const expectedMessageLength = initialMessageLength + Buffer.byteLength(msg, encoding);
    assert.strictEqual(
      pool.md.messageLength,
      expectedMessageLength,
      'md.messageLength should be increased by the length of the input message'
    );

    // Verify that the input buffer now contains the new bytes
    const expectedInputLength = initialInputLength + Buffer.byteLength(msg, encoding);
    assert.strictEqual(
      pool._input.length(),
      expectedInputLength,
      'input buffer length should reflect the added message bytes'
    );

    done();
  });
});