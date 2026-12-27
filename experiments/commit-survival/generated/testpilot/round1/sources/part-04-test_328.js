let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[0].update', function(done) {
    // Grab a valid pool (the default number of pools is 3, so index 0 is safe)
    const pool = node_forge.random.pools[0];
    // The pool object contains an internal message‑digest instance (md)
    const md = pool.md;

    // Record the initial state
    const initMessageLength = md.messageLength;
    const initFullMessageLength = md.fullMessageLength.slice(); // copy

    // Prepare a test string and call update with utf8 encoding
    const testStr = 'abc';
    const ret = pool.update(testStr, 'utf8');

    // The function should return the same md object
    assert.strictEqual(ret, md, 'update should return the md object');

    // Message length should have increased by the byte length of the UTF‑8 string
    const expectedMsgLen = initMessageLength + testStr.length;
    assert.strictEqual(md.messageLength, expectedMsgLen,
      'md.messageLength should be increased by the length of the input');

    // Compute the expected fullMessageLength using the same algorithm as the source
    // (this mirrors the carry handling in the implementation)
    const len = testStr.length;
    const lenParts = [(len / 0x100000000) >>> 0, len >>> 0];
    const expectedFull = initFullMessageLength.slice();

    for (let i = expectedFull.length - 1; i >= 0; --i) {
      expectedFull[i] += lenParts[1];
      lenParts[1] = lenParts[0] + ((expectedFull[i] / 0x100000000) >>> 0);
      expectedFull[i] = expectedFull[i] >>> 0;
      lenParts[0] = ((lenParts[1] / 0x100000000) >>> 0);
    }

    // Verify that the fullMessageLength matches the expected value
    assert.deepStrictEqual(md.fullMessageLength, expectedFull,
      'md.fullMessageLength should be correctly updated with carry handling');

    // Also verify that calling update without an explicit encoding treats the input as raw bytes
    const rawBytes = '\x00\x01\x02';
    const beforeLen = md.messageLength;
    const beforeFull = md.fullMessageLength.slice();
    pool.update(rawBytes); // no encoding argument

    const afterLen = md.messageLength;
    assert.strictEqual(afterLen, beforeLen + rawBytes.length,
      'When no encoding is supplied, length should increase by raw byte length');

    // Clean up (optional): reset the pool's md state to avoid side‑effects for other tests
    // (Here we simply restore the original values)
    md.messageLength = initMessageLength;
    md.fullMessageLength = initFullMessageLength;

    done();
  });
});