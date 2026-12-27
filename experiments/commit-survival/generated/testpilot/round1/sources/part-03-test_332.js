let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[10].update', function (done) {
    // Create a fresh PRNG instance – this exposes the entropy pools array.
    const prng = forge.random.createInstance();

    // Grab the 11th entropy pool (index 10)
    const pool = prng.pools[10];

    // The pool should expose an md (message‑digest) object
    assert(pool.md, 'pool should have an md property');

    // Record the current message length (may be undefined on first use)
    const initialMessageLength = pool.md.messageLength || 0;

    // Message to feed into the pool – simple ASCII so UTF‑8 length == string length
    const msg = 'test';
    const encoding = 'utf8';

    // Call update and capture the returned md object
    const returnedMd = pool.update(msg, encoding);

    // The function should return the same md object that lives on the pool
    assert.strictEqual(
      returnedMd,
      pool.md,
      "update should return the pool's md object"
    );

    // Verify that the messageLength field was increased by the byte length of the message
    const expectedLength = initialMessageLength + msg.length; // UTF‑8 encoding of ASCII is 1 byte per char
    assert.strictEqual(
      pool.md.messageLength,
      expectedLength,
      'md.messageLength should be incremented by the length of the input message'
    );

    // Ensure the internal input buffer was updated (length should be >= msg length)
    // _input is a forge.util.ByteBuffer; we can safely inspect its length()
    assert(
      pool._input && typeof pool._input.length === 'function',
      'pool should have an _input ByteBuffer'
    );
    assert(
      pool._input.length() >= msg.length,
      'input buffer length should be at least the length of the message added'
    );

    done();
  });
});