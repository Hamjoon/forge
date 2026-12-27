let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[1].update', function(done) {
    // Create a fresh random instance so we can reliably access its pools
    const rand = forge.random.createInstance();
    // Grab the second entropy pool
    const pool = rand.pools[1];
    assert(pool, 'Random pool at index 1 should exist');

    // Keep a reference to the internal message‑digest state
    const md = pool.md;
    assert(md, 'Pool should expose an internal md object');

    // Snapshot the initial state
    const initialMessageLength = md.messageLength;
    const initialFull = md.fullMessageLength.slice(); // copy array

    // ---- Test UTF‑8 encoding handling ----
    const utf8Str = 'é'; // U+00E9 → two UTF‑8 bytes
    const retMd = pool.update(utf8Str, 'utf8');
    // The update method returns the md object; ensure we got the same reference
    assert.strictEqual(retMd, md, 'update should return the internal md object');

    // After encoding, the length added should be 2 bytes
    const addedUtf8Len = 2;
    assert.strictEqual(
      md.messageLength,
      initialMessageLength + addedUtf8Len,
      'messageLength should increase by 2 for a UTF‑8 encoded character'
    );

    // fullMessageLength[1] (low 32‑bit word) should also increase by 2 (mod 2^32)
    const expectedFullLowAfterUtf8 = (initialFull[1] + addedUtf8Len) >>> 0;
    assert.strictEqual(
      md.fullMessageLength[1],
      expectedFullLowAfterUtf8,
      'fullMessageLength low word should increase by 2 after UTF‑8 update'
    );

    // ---- Test raw (no encoding) update ----
    const prevMessageLength = md.messageLength;
    const prevFullLow = md.fullMessageLength[1];
    const rawBytes = '\x00\x01\x02'; // three raw bytes
    pool.update(rawBytes); // no encoding argument

    const addedRawLen = rawBytes.length; // should be 3
    assert.strictEqual(
      md.messageLength,
      prevMessageLength + addedRawLen,
      'messageLength should increase by raw byte length'
    );

    const expectedFullLowAfterRaw = (prevFullLow + addedRawLen) >>> 0;
    assert.strictEqual(
      md.fullMessageLength[1],
      expectedFullLowAfterRaw,
      'fullMessageLength low word should increase by raw byte length'
    );

    done();
  });
});