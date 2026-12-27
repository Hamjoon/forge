let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge'); // use the main forge export

describe('test node_forge', function() {
  it('test node_forge.random.pools[0].update', function(done) {
    try {
      // Grab the first pool (index 0) – the pool array is usually much smaller than 13
      const pool = forge.random.pools[0];
      if (!pool) {
        throw new Error('Random pool not found – ensure node-forge version provides pools');
      }

      // --- Helper to get current input buffer length ---
      const getInputLength = () => {
        // forge.util.ByteBuffer has a length() method that returns total bytes
        return pool._input.length();
      };

      // 1. Verify that UTF‑8 encoding expands multibyte characters
      const multiChar = 'é'; // U+00E9, two bytes in UTF‑8, one byte in binary string
      const initialMsgLen = pool.md.messageLength;
      const initialInputLen = getInputLength();

      // Call update with explicit 'utf8' encoding
      pool.update(multiChar, 'utf8');

      // After UTF‑8 encoding, messageLength should have increased by 2 bytes
      assert.strictEqual(
        pool.md.messageLength,
        initialMsgLen + 2,
        'md.messageLength should increase by 2 for UTF‑8 encoded "é"'
      );

      // Input buffer should also have grown by 2 bytes
      assert.strictEqual(
        getInputLength(),
        initialInputLen + 2,
        'input buffer length should increase by 2 after UTF‑8 update'
      );

      // 2. Verify that without specifying 'utf8' the raw string length is used
      const rawChar = 'é';
      const beforeMsgLen2 = pool.md.messageLength;
      const beforeInputLen2 = getInputLength();

      // Call update without encoding argument
      pool.update(rawChar); // encoding undefined

      // Now the length should increase by 1 (raw binary string length)
      assert.strictEqual(
        pool.md.messageLength,
        beforeMsgLen2 + 1,
        'md.messageLength should increase by 1 when no UTF‑8 encoding is applied'
      );

      // Input buffer should also have grown by 1 byte
      assert.strictEqual(
        getInputLength(),
        beforeInputLen2 + 1,
        'input buffer length should increase by 1 after non‑UTF‑8 update'
      );

      // 3. Verify that a normal ASCII string updates correctly
      const ascii = 'hello';
      const beforeMsgLen3 = pool.md.messageLength;
      const beforeInputLen3 = getInputLength();

      pool.update(ascii, 'utf8');

      assert.strictEqual(
        pool.md.messageLength,
        beforeMsgLen3 + ascii.length,
        'md.messageLength should increase by ascii length'
      );
      assert.strictEqual(
        getInputLength(),
        beforeInputLen3 + ascii.length,
        'input buffer length should increase by ascii length'
      );

      done();
    } catch (err) {
      done(err);
    }
  });
});