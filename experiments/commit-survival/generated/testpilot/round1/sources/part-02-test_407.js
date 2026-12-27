let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[19].update', function (done) {
    // Create a fresh PRNG instance so we can safely reach into its internal pools.
    const prng = forge.random.createInstance();

    // The internal PRNG implementation stores its pools on the hidden `_prng` object.
    // This is not part of the public API, but it is where the `md` (message‑digest)
    // objects live, which is what we need for this test.
    const pool = prng._prng.pools[19];
    const md = pool.md;

    // Helper to compute expected 64‑bit length addition (high, low words).
    function expectedFullLength(oldFull, add) {
      const low = (oldFull[1] + add) >>> 0;
      const carry = (oldFull[1] + add) > 0xffffffff ? 1 : 0;
      const high = (oldFull[0] + carry) >>> 0;
      return [high, low];
    }

    // ----- Test 1: simple ASCII string with explicit utf8 encoding -----
    const asciiMsg = 'abc';
    const asciiLen = asciiMsg.length; // 3 bytes
    const startMsgLen = md.messageLength;
    const startFull = md.fullMessageLength.slice(); // copy

    const ret1 = pool.update(asciiMsg, 'utf8');
    // update should return the same md object
    assert.strictEqual(ret1, md, 'update should return the md object');

    // messageLength should increase by the byte length of the message
    assert.strictEqual(
      md.messageLength,
      startMsgLen + asciiLen,
      'messageLength should be increased by ascii length'
    );

    // fullMessageLength should reflect a 64‑bit addition
    const [expHigh1, expLow1] = expectedFullLength(startFull, asciiLen);
    assert.strictEqual(
      md.fullMessageLength[0],
      expHigh1,
      'fullMessageLength high word should be correct after ascii update'
    );
    assert.strictEqual(
      md.fullMessageLength[1],
      expLow1,
      'fullMessageLength low word should be correct after ascii update'
    );

    // ----- Test 2: Unicode string with utf8 encoding -----
    const unicodeMsg = 'é'; // U+00E9, 2 bytes in UTF‑8
    const unicodeBytes = forge.util.encodeUtf8(unicodeMsg).length; // 2
    const startMsgLen2 = md.messageLength;
    const startFull2 = md.fullMessageLength.slice();

    const ret2 = pool.update(unicodeMsg, 'utf8');
    assert.strictEqual(ret2, md, 'update should still return the md object');

    // Verify length accounting for UTF‑8 bytes
    assert.strictEqual(
      md.messageLength,
      startMsgLen2 + unicodeBytes,
      'messageLength should be increased by UTF‑8 byte length of unicode string'
    );

    const [expHigh2, expLow2] = expectedFullLength(startFull2, unicodeBytes);
    assert.strictEqual(
      md.fullMessageLength[0],
      expHigh2,
      'fullMessageLength high word should be correct after unicode update'
    );
    assert.strictEqual(
      md.fullMessageLength[1],
      expLow2,
      'fullMessageLength low word should be correct after unicode update'
    );

    done();
  });
});