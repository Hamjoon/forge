let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[29].update', function (done) {
    // Grab the pool we want to test
    const pool = node_forge.random.pools[29];

    // Ensure the pool has a message‑digest instance (forge creates it lazily)
    if (!pool.md) {
      // Most pools use SHA‑256; adjust if a different algorithm is used
      pool.md = node_forge.md.sha256.create();
    }

    // Preserve the initial state so we can compute expected values
    const initMsgLen = pool.md.messageLength;
    const initFull = pool.md.fullMessageLength.slice(); // copy array

    // ---- Test with UTF‑8 encoding ----
    const utf8Msg = 'hello';
    const utf8Encoded = node_forge.util.encodeUtf8(utf8Msg);
    const expectedUtf8Len = utf8Encoded.length; // bytes added

    // Use the underlying md object’s update method (pool.update is undefined)
    const mdAfterUtf8 = pool.md.update(utf8Msg, 'utf8');

    // The returned object should be the same md object
    assert.strictEqual(
      mdAfterUtf8,
      pool.md,
      'update should return the md object'
    );

    // Verify messageLength increased correctly
    assert.strictEqual(
      mdAfterUtf8.messageLength,
      initMsgLen + expectedUtf8Len,
      'messageLength should increase by UTF‑8 byte length'
    );

    // Verify fullMessageLength[0] increased (no overflow for small values)
    assert.strictEqual(
      mdAfterUtf8.fullMessageLength[0],
      initFull[0] + expectedUtf8Len,
      'fullMessageLength[0] should increase by UTF‑8 byte length'
    );

    // The other words of fullMessageLength should stay unchanged
    for (let i = 1; i < initFull.length; ++i) {
      assert.strictEqual(
        mdAfterUtf8.fullMessageLength[i],
        initFull[i],
        `fullMessageLength[${i}] should remain unchanged`
      );
    }

    // ---- Test without specifying encoding (binary path) ----
    const binaryMsg = 'world';
    const expectedBinaryLen = binaryMsg.length; // raw string length, no UTF‑8 conversion

    const mdAfterBinary = pool.md.update(binaryMsg); // encoding omitted

    // Verify cumulative messageLength
    assert.strictEqual(
      mdAfterBinary.messageLength,
      initMsgLen + expectedUtf8Len + expectedBinaryLen,
      'messageLength should accumulate across calls'
    );

    // Verify cumulative fullMessageLength[0]
    assert.strictEqual(
      mdAfterBinary.fullMessageLength[0],
      initFull[0] + expectedUtf8Len + expectedBinaryLen,
      'fullMessageLength[0] should accumulate across calls'
    );

    done();
  });
});