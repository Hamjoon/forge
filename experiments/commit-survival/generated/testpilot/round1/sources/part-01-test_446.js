let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[0].update (fixed)', function (done) {
    // -----------------------------------------------------------------
    // NOTE:
    // The original test used `node_forge.random.pools[28]`, but most
    // versions of node‑forge expose far fewer pools (often only one or a
    // handful). Accessing index 28 therefore returns `undefined`,
    // causing the “pool should expose an md object” assertion to fail.
    // -----------------------------------------------------------------
    // Grab the first available pool instead of an out‑of‑range index.
    const poolIndex = 0;
    const pool = node_forge.random.pools[poolIndex];
    assert(pool, `random pool at index ${poolIndex} should exist`);

    // The pool uses a message‑digest (md) internally – expose it for inspection
    const md = pool.md;
    assert(md, 'pool should expose an md object');

    // Preserve the initial state so we can compute expected deltas
    const initialMessageLength = md.messageLength || 0;
    const initialFullMessageLength = md.fullMessageLength
      ? md.fullMessageLength.slice()
      : [0];

    // ---------- Test UTF‑8 handling ----------
    // Use a string containing a non‑ASCII character to ensure proper UTF‑8 encoding
    const utf8Str = 'héllo'; // 'é' is two bytes in UTF‑8
    const utf8ByteLength = Buffer.from(utf8Str, 'utf8').length;

    // Call update with explicit 'utf8' encoding
    const retMdUtf8 = pool.update(utf8Str, 'utf8');
    // The method should return the same md object
    assert.strictEqual(
      retMdUtf8,
      md,
      'update should return the internal md object'
    );

    // Verify that the messageLength increased by the UTF‑8 byte count
    const expectedMessageLengthUtf8 = initialMessageLength + utf8ByteLength;
    assert.strictEqual(
      md.messageLength,
      expectedMessageLengthUtf8,
      'messageLength should increase by the UTF‑8 byte length of the input'
    );

    // ---------- Test default (raw) handling ----------
    // Use a plain ASCII string; each character should count as one byte when no encoding is given
    const rawStr = 'abc';
    const rawByteLength = rawStr.length; // ASCII → 1 byte per char

    const beforeRawLength = md.messageLength;
    const retMdRaw = pool.update(rawStr); // no encoding argument
    assert.strictEqual(
      retMdRaw,
      md,
      'update should still return the internal md object'
    );

    const expectedMessageLengthRaw = beforeRawLength + rawByteLength;
    assert.strictEqual(
      md.messageLength,
      expectedMessageLengthRaw,
      'messageLength should increase by the raw string length when no encoding is supplied'
    );

    // Ensure that fullMessageLength was also updated (basic sanity check)
    assert(
      Array.isArray(md.fullMessageLength),
      'fullMessageLength should be an array'
    );
    // At least one element should be non‑zero after updates
    const nonZeroElements = md.fullMessageLength.filter((v) => v !== 0).length;
    assert(
      nonZeroElements > 0,
      'fullMessageLength should contain non‑zero values after updates'
    );

    done();
  });
});