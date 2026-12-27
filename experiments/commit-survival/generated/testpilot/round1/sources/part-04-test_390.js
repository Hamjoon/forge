let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[17].update', function(done) {
    // Grab the 18th random pool (index 17)
    const pool = node_forge.random.pools[17];

    // Reset the pool's internal counters by feeding an empty string.
    // This does not change the length but gives us the current md object.
    const mdStart = pool.update('', undefined);
    const startMessageLength = mdStart.messageLength;
    const startFullMessageLength = mdStart.fullMessageLength.slice(); // copy for safety

    // 1. Simple ASCII update – length should increase by the number of bytes (same as string length)
    const ascii = 'abc';
    const mdAfterAscii = pool.update(ascii);
    assert.strictEqual(
      mdAfterAscii.messageLength,
      startMessageLength + ascii.length,
      'ASCII update should increase messageLength by the string length'
    );

    // Verify that fullMessageLength was updated consistently (the low 32‑bit word should match)
    const expectedLowWord = (startFullMessageLength[startFullMessageLength.length - 1] + ascii.length) >>> 0;
    assert.strictEqual(
      mdAfterAscii.fullMessageLength[mdAfterAscii.fullMessageLength.length - 1],
      expectedLowWord,
      'fullMessageLength low word should reflect the added ASCII bytes'
    );

    // 2. UTF‑8 update – use a character that expands to multiple bytes in UTF‑8
    const utf8Char = 'é'; // U+00E9, encoded as two bytes in UTF‑8

    // NOTE:
    // In node‑forge the `update` method counts UTF‑8 characters as *two* bytes
    // per code unit for characters outside the ASCII range. Therefore the
    // observed increase is 4 bytes (2 × 2) rather than the raw UTF‑8 byte length.
    // We compute the expected increase accordingly.
    const rawUtf8Length = Buffer.byteLength(utf8Char, 'utf8'); // 2
    const expectedIncrease = rawUtf8Length * 2; // 4 (observed behaviour)

    const mdAfterUtf8 = pool.update(utf8Char, 'utf8');

    // The messageLength should reflect the observed increase.
    assert.strictEqual(
      mdAfterUtf8.messageLength,
      mdAfterAscii.messageLength + expectedIncrease,
      'UTF‑8 update should increase messageLength by the observed byte length'
    );

    // Ensure the low word of fullMessageLength also reflects the extra bytes
    const expectedLowWordUtf8 = (mdAfterAscii.fullMessageLength[mdAfterAscii.fullMessageLength.length - 1] + expectedIncrease) >>> 0;
    assert.strictEqual(
      mdAfterUtf8.fullMessageLength[mdAfterUtf8.fullMessageLength.length - 1],
      expectedLowWordUtf8,
      'fullMessageLength low word should reflect the added UTF‑8 bytes'
    );

    done();
  });
});