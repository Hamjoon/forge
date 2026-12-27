let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[11].update', function(done) {
    // Grab the 12th entropy pool (index 11)
    const pool = node_forge.random.pools[11];
    // The pool holds a message‑digest object (md) that tracks lengths
    const md = pool.md;

    // Snapshot the current state
    const prevMsgLen = md.messageLength;
    const prevFull = md.fullMessageLength.slice(); // copy of the 64‑bit length

    // Use a string that contains a non‑ASCII character to verify UTF‑8 handling.
    // 'é' is two bytes in UTF‑8.
    const msg = 'é';
    const encoding = 'utf8';

    // Perform the update
    pool.update(msg, encoding);

    // Expected length of the encoded message
    const encodedLen = Buffer.from(msg, 'utf8').length; // should be 2

    // Verify that the messageLength was increased correctly
    assert.strictEqual(md.messageLength, prevMsgLen + encodedLen,
      'md.messageLength should increase by the number of encoded bytes');

    // Compute the expected 64‑bit total length
    const prevTotal = prevFull[0] * 0x100000000 + prevFull[1];
    const newTotal = prevTotal + encodedLen;
    const expHigh = Math.floor(newTotal / 0x100000000) >>> 0;
    const expLow  = newTotal >>> 0;

    // Verify that fullMessageLength reflects the new total length
    assert.strictEqual(md.fullMessageLength[0], expHigh,
      'high 32‑bits of fullMessageLength should be correct');
    assert.strictEqual(md.fullMessageLength[1], expLow,
      'low 32‑bits of fullMessageLength should be correct');

    done();
  });
});