let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[0].update', function(done) {
    // Grab the pool (index 0 is the default high‑entropy pool in current forge versions)
    const pool = node_forge.random.pools[0];
    // Ensure the pool and its message‑digest object exist
    assert.ok(pool, 'random pool should exist');
    assert.ok(pool.md, 'pool.md (message‑digest) should exist');

    // Helper to get a shallow copy of the fullMessageLength array (if present)
    const copyFullMessageLength = () => {
      // Some forge versions expose fullMessageLength, others do not.
      // Guard against undefined.
      return pool.md.fullMessageLength ? pool.md.fullMessageLength.slice() : null;
    };

    // --- Test 1: ASCII string with explicit utf8 encoding ---
    const asciiMsg = 'test'; // 4 ASCII characters = 4 bytes
    const initialMsgLen1 = pool.md.messageLength;
    const initialFull1 = copyFullMessageLength();

    // Perform the update
    pool.update(asciiMsg, 'utf8');

    // Verify that the message length increased by 4 bytes
    assert.strictEqual(
      pool.md.messageLength,
      initialMsgLen1 + 4,
      'md.messageLength should increase by 4 for ASCII "test"'
    );

    // Verify that fullMessageLength was updated (if the property exists)
    const afterFull1 = copyFullMessageLength();
    if (initialFull1 !== null) {
      assert.notDeepStrictEqual(
        afterFull1,
        initialFull1,
        'fullMessageLength should be updated after processing'
      );
    }

    // --- Test 2: Non‑ASCII character with utf8 encoding ---
    const unicodeMsg = 'é'; // U+00E9, 2 bytes in UTF‑8
    const initialMsgLen2 = pool.md.messageLength;
    const initialFull2 = copyFullMessageLength();

    pool.update(unicodeMsg, 'utf8');

    // Verify that the message length increased by 2 bytes (UTF‑8 encoding)
    assert.strictEqual(
      pool.md.messageLength,
      initialMsgLen2 + 2,
      'md.messageLength should increase by 2 for UTF‑8 encoded "é"'
    );

    // Ensure fullMessageLength changed again (if present)
    const afterFull2 = copyFullMessageLength();
    if (initialFull2 !== null) {
      assert.notDeepStrictEqual(
        afterFull2,
        initialFull2,
        'fullMessageLength should be updated after processing Unicode string'
      );
    }

    // --- Test 3: No encoding argument (raw string) ---
    const rawMsg = 'raw';
    const initialMsgLen3 = pool.md.messageLength;
    const initialFull3 = copyFullMessageLength();

    // When encoding is omitted, the function should treat the string as raw bytes.
    // For plain ASCII this is equivalent to UTF‑8, so length = 3.
    pool.update(rawMsg);

    assert.strictEqual(
      pool.md.messageLength,
      initialMsgLen3 + rawMsg.length,
      'md.messageLength should increase by rawMsg.length when no encoding is given'
    );

    const afterFull3 = copyFullMessageLength();
    if (initialFull3 !== null) {
      assert.notDeepStrictEqual(
        afterFull3,
        initialFull3,
        'fullMessageLength should be updated after processing raw string'
      );
    }

    done();
  });
});