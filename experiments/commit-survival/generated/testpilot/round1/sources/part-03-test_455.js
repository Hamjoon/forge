let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.getBytes', function (done) {
    // ensure the async callback is actually asynchronous
    let syncFlag = false;

    // request 32 random bytes asynchronously
    node_forge.random.getBytes(32, function (bytes) {
      // The callback should be called after the current call stack
      assert.strictEqual(syncFlag, true, 'callback was not asynchronous');

      // -----------------------------------------------------------------
      // node‑forge may return a binary string *or* a Buffer (in Node.js).
      // Accept either type and normalise it to an array of byte values.
      // -----------------------------------------------------------------
      const isString = typeof bytes === 'string';
      const isBuffer = Buffer.isBuffer(bytes);
      assert.ok(isString || isBuffer, 'bytes should be a string or Buffer');

      // Verify the length (both Buffer and binary string expose .length as byte count)
      assert.strictEqual(bytes.length, 32, 'bytes length should match requested count');

      // Convert to an array of numeric byte values for the randomness check
      const byteValues = isString
        ? Array.from(bytes).map(ch => ch.charCodeAt(0))   // binary string → char codes
        : Array.from(bytes);                              // Buffer → already numbers

      // Verify that the bytes are not all identical (basic randomness check)
      const uniqueValues = new Set(byteValues);
      assert.ok(
        uniqueValues.size > 1,
        'bytes appear to be non‑random (all identical)'
      );

      done();
    });

    // set the flag after the async call has been queued
    syncFlag = true;
  });
});