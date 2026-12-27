let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[19].update', function(done) {
    // Grab the 20th random pool (index 19)
    const pool = node_forge.random.pools[19];
    assert(pool, 'Pool 19 should exist');

    // ---- Helper to capture current md state ----
    const captureState = () => ({
      messageLength: pool.md.messageLength,
      fullMessageLength: pool.md.fullMessageLength.slice()
    });

    // ---- Test 1: update with UTF‑8 encoding ----
    const stateBeforeUtf8 = captureState();
    const utf8Msg = 'hello world';               // simple ASCII string
    const resultUtf8 = pool.update(utf8Msg, 'utf8');

    // The method should return the md object itself
    assert.strictEqual(resultUtf8, pool.md, 'update should return the md object');

    // Expected length in bytes (UTF‑8)
    const expectedLenUtf8 = Buffer.byteLength(utf8Msg, 'utf8');
    const expectedMessageLengthUtf8 = stateBeforeUtf8.messageLength + expectedLenUtf8;

    // Verify messageLength was incremented correctly
    assert.strictEqual(
      pool.md.messageLength,
      expectedMessageLengthUtf8,
      'md.messageLength should be increased by the UTF‑8 byte length of the message'
    );

    // For small messages the high 32‑bit word stays 0; low word equals total length modulo 2³²
    const lowWordUtf8 = expectedMessageLengthUtf8 >>> 0;
    assert.strictEqual(
      pool.md.fullMessageLength[1],
      lowWordUtf8,
      'md.fullMessageLength low word should match the total length modulo 2³²'
    );
    assert.strictEqual(
      pool.md.fullMessageLength[0],
      0,
      'md.fullMessageLength high word should be 0 for lengths < 2³²'
    );

    // ---- Test 2: update without specifying encoding (binary string) ----
    const binaryMsg = String.fromCharCode(0x00, 0xFF, 0x7F); // three raw bytes
    const stateBeforeBin = captureState();
    const resultBin = pool.update(binaryMsg); // no encoding argument

    // The method still returns the md object
    assert.strictEqual(resultBin, pool.md, 'update should still return the md object when no encoding is given');

    // Length in bytes is simply the string length (each char is a byte)
    const expectedLenBin = binaryMsg.length;
    const expectedMessageLengthBin = stateBeforeBin.messageLength + expectedLenBin;

    assert.strictEqual(
      pool.md.messageLength,
      expectedMessageLengthBin,
      'md.messageLength should be increased by the binary string length'
    );

    // Verify low word again (still well below 2³²)
    const lowWordBin = expectedMessageLengthBin >>> 0;
    assert.strictEqual(
      pool.md.fullMessageLength[1],
      lowWordBin,
      'md.fullMessageLength low word should reflect the new total length'
    );
    assert.strictEqual(
      pool.md.fullMessageLength[0],
      0,
      'md.fullMessageLength high word should remain 0 for small totals'
    );

    done();
  });
});