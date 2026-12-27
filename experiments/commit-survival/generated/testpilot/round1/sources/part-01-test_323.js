let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge'); // use the exported forge object

describe('test node_forge', function () {
  it('test node-forge.random.pools[4].update', function (done) {
    // Grab the 5th random pool (index 4) via the public getter
    const pool = forge.random.getPool(4);

    // Preserve the original state so we can compute expected deltas
    const initialMsgLen = pool.md.messageLength;
    const initialFull = pool.md.fullMessageLength.slice(); // copy the array
    const initialInputLen = pool._input.length();

    // ---- Test UTF‑8 handling ----
    const utf8Msg = 'abcd'; // 4 bytes in UTF‑8
    const ret = pool.update(utf8Msg, 'utf8');

    // The function should return the internal md object
    assert.strictEqual(ret, pool.md, 'update should return the md object');

    // messageLength should have increased by the UTF‑8 byte length (4)
    assert.strictEqual(
      pool.md.messageLength,
      initialMsgLen + 4,
      'messageLength should increase by 4 for UTF‑8 input'
    );

    // The low‑order word of fullMessageLength should also increase by 4
    const lowIdx = pool.md.fullMessageLength.length - 1;
    const expectedLow = (initialFull[lowIdx] + 4) >>> 0;
    assert.strictEqual(
      pool.md.fullMessageLength[lowIdx],
      expectedLow,
      'fullMessageLength low word should increase by 4'
    );

    // The input buffer should now contain the new bytes
    const afterInputLen = pool._input.length();
    assert.strictEqual(
      afterInputLen,
      initialInputLen + 4,
      'input buffer length should increase by 4 after UTF‑8 update'
    );

    // ---- Test without explicit encoding (raw bytes) ----
    // Use a binary string containing non‑ASCII bytes
    const binaryMsg = String.fromCharCode(0xff, 0x00, 0x7f); // 3 bytes
    const beforeMsgLen = pool.md.messageLength;
    const beforeFullLow = pool.md.fullMessageLength[lowIdx];
    const beforeInputLen = pool._input.length();

    // No encoding argument – the function should treat the string as raw bytes
    pool.update(binaryMsg);

    // Lengths should have increased by 3
    assert.strictEqual(
      pool.md.messageLength,
      beforeMsgLen + 3,
      'messageLength should increase by raw byte length when encoding is omitted'
    );
    assert.strictEqual(
      pool.md.fullMessageLength[lowIdx],
      (beforeFullLow + 3) >>> 0,
      'fullMessageLength low word should increase by 3 for raw input'
    );
    assert.strictEqual(
      pool._input.length(),
      beforeInputLen + 3,
      'input buffer length should increase by 3 for raw input'
    );

    done();
  });
});