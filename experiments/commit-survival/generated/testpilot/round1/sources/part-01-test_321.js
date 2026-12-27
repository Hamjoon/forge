let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[4].update', function(done) {
    const pool = node_forge.random.pools[4];
    // pool must expose an update function
    assert.strictEqual(typeof pool.update, 'function');

    // --- Test with UTF-8 encoding ---
    // capture state before update
    const mdBeforeUtf8 = pool.update ? pool.update('', undefined) : null; // ensure md exists
    const md = mdBeforeUtf8 || pool.md; // fallback to internal md if needed
    const startMsgLenUtf8 = md.messageLength || 0;
    const startFullUtf8 = md.fullMessageLength ? md.fullMessageLength.slice() : [0, 0];

    // update with a known ASCII string (3 bytes)
    const resultUtf8 = pool.update('abc', 'utf8');
    // result should be the md object
    assert.strictEqual(resultUtf8, md);
    // messageLength should have increased by 3
    assert.strictEqual(md.messageLength, startMsgLenUtf8 + 3);
    // low 32‑bit word of fullMessageLength should have increased by 3
    const lowIdx = md.fullMessageLength.length - 1;
    const expectedLowUtf8 = (startFullUtf8[lowIdx] + 3) >>> 0;
    assert.strictEqual(md.fullMessageLength[lowIdx], expectedLowUtf8);

    // --- Test without specifying encoding (raw string length) ---
    // Use a non‑ASCII character: 'é' (U+00E9). In UTF‑8 this is 2 bytes, but string length is 1.
    const startMsgLenRaw = md.messageLength;
    const startFullRaw = md.fullMessageLength.slice();

    const resultRaw = pool.update('é'); // no encoding argument
    assert.strictEqual(resultRaw, md);
    // Since no encoding, the function treats the string as raw bytes; length should be 1
    assert.strictEqual(md.messageLength, startMsgLenRaw + 1);
    const expectedLowRaw = (startFullRaw[lowIdx] + 1) >>> 0;
    assert.strictEqual(md.fullMessageLength[lowIdx], expectedLowRaw);

    done();
  });
});