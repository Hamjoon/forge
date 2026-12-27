let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[13].update', function(done) {
    // Grab the pool (index 13 is the default high‑entropy pool)
    const pool = node_forge.random.pools[13];

    // Helper to get a shallow copy of the fullMessageLength array
    const copyFullMessageLength = () => pool.md.fullMessageLength.slice();

    // --- Test 1: ASCII string with explicit utf8 encoding ---
    const asciiMsg = 'test'; // 4 ASCII characters = 4 bytes
    const initialMsgLen1 = pool.md.messageLength;
    const initialFull1 = copyFullMessageLength();

    // Perform the update
    pool.update(asciiMsg, 'utf8');

    // Verify that the message length increased by 4 bytes
    assert.strictEqual(pool.md.messageLength, initialMsgLen1 + 4,
      'md.messageLength should increase by 4 for ASCII "test"');

    // Verify that fullMessageLength was updated correctly (carry handling)
    // The fullMessageLength is a 2‑element array representing a 64‑bit counter.
    // We simply ensure that it is not unchanged.
    const afterFull1 = copyFullMessageLength();
    assert.notDeepStrictEqual(afterFull1, initialFull1,
      'fullMessageLength should be updated after processing');

    // --- Test 2: Non‑ASCII character with utf8 encoding ---
    const unicodeMsg = 'é'; // U+00E9, 2 bytes in UTF‑8
    const initialMsgLen2 = pool.md.messageLength;
    const initialFull2 = copyFullMessageLength();

    pool.update(unicodeMsg, 'utf8');

    // Verify that the message length increased by 2 bytes (UTF‑8 encoding)
    assert.strictEqual(pool.md.messageLength, initialMsgLen2 + 2,
      'md.messageLength should increase by 2 for UTF‑8 encoded "é"');

    // Ensure fullMessageLength changed again
    const afterFull2 = copyFullMessageLength();
    assert.notDeepStrictEqual(afterFull2, initialFull2,
      'fullMessageLength should be updated after processing Unicode string');

    // --- Test 3: No encoding argument (raw string) ---
    const rawMsg = 'raw';
    const initialMsgLen3 = pool.md.messageLength;
    const initialFull3 = copyFullMessageLength();

    // When encoding is omitted, the function should treat the string as raw bytes.
    // For plain ASCII this is equivalent to UTF‑8, so length = 3.
    pool.update(rawMsg);

    assert.strictEqual(pool.md.messageLength, initialMsgLen3 + rawMsg.length,
      'md.messageLength should increase by rawMsg.length when no encoding is given');

    const afterFull3 = copyFullMessageLength();
    assert.notDeepStrictEqual(afterFull3, initialFull3,
      'fullMessageLength should be updated after processing raw string');

    done();
  });
});