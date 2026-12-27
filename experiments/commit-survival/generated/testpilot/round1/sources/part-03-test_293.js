let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[2].update', function(done) {
    // Grab the third entropy pool
    const pool = node_forge.random.pools[2];
    const md = pool.md;

    // Save the initial state
    const initMsgLen = md.messageLength;
    const initFull = md.fullMessageLength.slice();

    // ---- Test UTF‑8 handling ----
    const utf8Msg = 'abc';               // 3 bytes when UTF‑8 encoded
    pool.update(utf8Msg, 'utf8');

    // Message length should have increased by 3
    assert.strictEqual(md.messageLength, initMsgLen + 3,
      'md.messageLength should increase by the UTF‑8 byte length');

    // fullMessageLength[0] should increase by 3 (mod 2^32), others unchanged
    const expected0 = (initFull[0] + 3) >>> 0;
    assert.strictEqual(md.fullMessageLength[0], expected0,
      'fullMessageLength[0] should reflect the added bytes');
    for (let i = 1; i < initFull.length; ++i) {
      assert.strictEqual(md.fullMessageLength[i], initFull[i],
        `fullMessageLength[${i}] should stay unchanged`);
    }

    // ---- Test non‑UTF‑8 (raw) handling ----
    // Create a binary string of 4 bytes (0x00,0x01,0x02,0x03)
    const rawMsg = String.fromCharCode(0, 1, 2, 3);
    const beforeRawLen = md.messageLength;
    pool.update(rawMsg, 'raw'); // any encoding other than 'utf8' is treated as raw

    // Message length should have increased by 4
    assert.strictEqual(md.messageLength, beforeRawLen + 4,
      'md.messageLength should increase by the raw byte length');

    done();
  });
});