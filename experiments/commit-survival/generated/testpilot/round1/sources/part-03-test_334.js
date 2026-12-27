let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test forge.md.sha256.update length handling', function(done) {
    // Use a fresh SHA‑256 message‑digest instance (the same API is used by the
    // random pools internally).
    const md = forge.md.sha256.create();

    // Ensure the md object has the expected properties
    assert(md && typeof md.update === 'function',
      'MD object or update method missing');
    assert(typeof md.messageLength === 'number',
      'MD.messageLength missing');
    assert(Array.isArray(md.fullMessageLength),
      'MD.fullMessageLength missing');

    // Record the initial state
    const initialMsgLen = md.messageLength;
    const initialFullMsgLen = md.fullMessageLength.slice(); // copy array

    // Test UTF‑8 encoding handling
    const testStr = 'abc'; // 3 bytes in UTF‑8
    const retMd = md.update(testStr, 'utf8');

    // The update method should return the same md object
    assert.strictEqual(retMd, md,
      'Returned md object should be the same instance');

    // Message length should have increased by 3
    assert.strictEqual(md.messageLength, initialMsgLen + 3,
      'Message length should increase by the number of UTF‑8 bytes');

    // Verify that fullMessageLength reflects the same increase (mod 2^32)
    // The last element of fullMessageLength holds the low 32‑bits of the length.
    const low32Mask = 0xFFFFFFFF;
    const expectedLow = (initialFullMsgLen[initialFullMsgLen.length - 1] + 3) & low32Mask;
    const actualLow = md.fullMessageLength[md.fullMessageLength.length - 1] & low32Mask;
    assert.strictEqual(actualLow, expectedLow,
      'fullMessageLength low 32‑bits should reflect the added bytes');

    // Test that calling update without specifying encoding does NOT re‑encode
    const beforeLen2 = md.messageLength;
    const binaryStr = String.fromCharCode(0xFF, 0x00, 0x7F); // raw binary string, 3 bytes
    md.update(binaryStr); // no encoding argument

    // Length should increase by 3 again
    assert.strictEqual(md.messageLength, beforeLen2 + 3,
      'Message length should increase by raw binary string length when no encoding is given');

    done();
  });
});