let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[20].update', function(done) {
    // Grab the 21st entropy pool (index 20) using the public API
    const pool = node_forge.random.getPool(20);

    // Preserve the original state so the test can be run repeatedly
    const originalMsgLen = pool.md.messageLength;
    // copy the two‑word length array [high, low]
    const originalFull = pool.md.fullMessageLength.slice();

    // Test data containing multibyte UTF‑8 characters
    const testStr = 'Hello, 世界';
    const encoding = 'utf8';
    const byteLen = Buffer.byteLength(testStr, 'utf8'); // expected byte length

    // Call the function under test
    const ret = pool.update(testStr, encoding);

    // The function should return the internal md object
    assert.strictEqual(ret, pool.md, 'update should return the md object');

    // Verify that messageLength was increased by the correct number of bytes
    const expectedMsgLen = originalMsgLen + byteLen;
    assert.strictEqual(
      pool.md.messageLength,
      expectedMsgLen,
      'md.messageLength should be increased by the byte length of the input'
    );

    // Compute the expected 64‑bit length representation (fullMessageLength = [high, low])
    const prevLow = originalFull[1] >>> 0;
    const prevHigh = originalFull[0] >>> 0;
    const newLow = (prevLow + byteLen) >>> 0;
    const carry = (prevLow + byteLen) >= 0x100000000 ? 1 : 0;
    const newHigh = (prevHigh + carry) >>> 0;

    // Verify the low and high words of the fullMessageLength array
    assert.strictEqual(
      pool.md.fullMessageLength[1],
      newLow,
      'fullMessageLength low word should reflect the added bytes'
    );
    assert.strictEqual(
      pool.md.fullMessageLength[0],
      newHigh,
      'fullMessageLength high word should reflect any overflow'
    );

    // Ensure the returned md object mirrors the internal state
    assert.strictEqual(ret.messageLength, pool.md.messageLength);
    assert.deepStrictEqual(ret.fullMessageLength, pool.md.fullMessageLength);

    done();
  });
});