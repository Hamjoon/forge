let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[24].update', function(done) {
    // Create a fresh random instance so the pool state is deterministic
    const rng = node_forge.random.createInstance();
    const pool = rng.pools[24];

    // Helper to get the byte length of a UTF‑8 string using forge's encoder
    const utf8ByteLength = (str) => node_forge.util.encodeUtf8(str).length;

    // 1. Initial state – update with empty string (no encoding)
    let md = pool.update('', undefined);
    assert.strictEqual(md.messageLength, 0, 'Initial messageLength should be 0');
    // fullMessageLength is an array of 2 32‑bit words representing a 64‑bit length:
    // [highWord, lowWord]
    assert.deepStrictEqual(md.fullMessageLength, [0, 0], 'Initial fullMessageLength should be [0,0]');

    // 2. Update with a UTF‑8 string and explicit 'utf8' encoding
    const msg1 = 'Hello, 世界'; // contains multibyte characters
    const expectedLen1 = utf8ByteLength(msg1);
    md = pool.update(msg1, 'utf8');
    assert.strictEqual(md.messageLength, expectedLen1,
      `messageLength after first update should be ${expectedLen1}`);
    // For small lengths the low word holds the total length
    assert.strictEqual(md.fullMessageLength[1], expectedLen1,
      `fullMessageLength low word should be ${expectedLen1}`);
    assert.strictEqual(md.fullMessageLength[0], 0,
      'fullMessageLength high word should remain 0');

    // 3. Update with a plain ASCII string (no encoding argument)
    const msg2 = 'Forge';
    const expectedLen2 = msg2.length; // ASCII => 1 byte per char
    const cumulativeLen = expectedLen1 + expectedLen2;
    md = pool.update(msg2);
    assert.strictEqual(md.messageLength, cumulativeLen,
      `messageLength after second update should be ${cumulativeLen}`);
    assert.strictEqual(md.fullMessageLength[1], cumulativeLen,
      `fullMessageLength low word should be ${cumulativeLen}`);
    assert.strictEqual(md.fullMessageLength[0], 0,
      'fullMessageLength high word should still be 0');

    // 4. Verify that the function returns the same md object each call
    const mdAgain = pool.update('', undefined);
    assert.strictEqual(mdAgain, md, 'update should return the same md object');

    done();
  });
});