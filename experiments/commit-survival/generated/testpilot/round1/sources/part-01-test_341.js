let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[8].update', function(done) {
    // Grab the pool we want to test
    const pool = node_forge.random.pools[8];

    // Reset internal state so the test is deterministic
    pool.md.messageLength = 0;
    pool.md.fullMessageLength = [0, 0];
    // Reset the input buffer (forge.util.createBuffer creates an empty buffer)
    pool._input = node_forge.util.createBuffer();

    // ---- Test 1: plain ASCII string (no encoding argument) ----
    const ascii = 'abc';
    const beforeAsciiLen = pool.md.messageLength;
    const mdReturnedAscii = pool.update(ascii);
    // The update method should return the same md object stored in the pool
    assert.strictEqual(mdReturnedAscii, pool.md, 'update should return the pool\'s md object');
    // Message length should increase by the number of bytes in the ASCII string
    assert.strictEqual(
      pool.md.messageLength,
      beforeAsciiLen + ascii.length,
      'messageLength should increase by the ASCII string length'
    );

    // ---- Test 2: UTF‑8 encoded string with multibyte character ----
    const multibyte = 'é'; // U+00E9, encoded as 2 bytes in UTF‑8
    const beforeUtf8Len = pool.md.messageLength;
    const mdReturnedUtf8 = pool.update(multibyte, 'utf8');
    assert.strictEqual(mdReturnedUtf8, pool.md, 'update should return the pool\'s md object for UTF‑8 input');

    // Compute expected byte length after UTF‑8 encoding
    const expectedUtf8Bytes = node_forge.util.encodeUtf8(multibyte).length;
    assert.strictEqual(
      pool.md.messageLength,
      beforeUtf8Len + expectedUtf8Bytes,
      'messageLength should increase by the UTF‑8 encoded byte length'
    );

    done();
  });
});