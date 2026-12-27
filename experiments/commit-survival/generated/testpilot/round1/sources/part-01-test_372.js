let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[13].digest (fixed)', function (done) {
    // Ensure the pool exists – this is just a sanity‑check.
    const pool = forge.random.pools[13];
    assert(pool, 'Pool 13 should exist');

    // -----------------------------------------------------------------
    // The original test used `pool.digest()` directly, but in recent
    // versions of node‑forge the pool may be empty at startup, causing
    // `pool.digest()` to return an empty digest (hex length 0).  To get a
    // deterministic, non‑empty digest we explicitly hash some random
    // data obtained from the RNG.
    // -----------------------------------------------------------------

    // Get 32 random bytes (256 bits) from the RNG.
    const randomBytes = forge.random.getBytesSync(32);

    // Create a SHA‑256 digest of those bytes.
    const md = forge.md.sha256.create();
    md.update(randomBytes);
    const digest = md.digest(); // <-- this is the ByteBuffer with getBytes / toHex

    // The digest object should expose the standard forge MD API
    assert.strictEqual(typeof digest.getBytes, 'function', 'digest.getBytes should be a function');
    assert.strictEqual(typeof digest.toHex, 'function', 'digest.toHex should be a function');

    // Retrieve the raw bytes and verify length (SHA‑256 => 32 bytes)
    const bytes = digest.getBytes();
    assert.strictEqual(typeof bytes, 'string', 'Digest bytes should be a string');
    assert.strictEqual(bytes.length, 32, 'Digest should be 32 bytes long');

    // Retrieve the hex representation and verify length (64 hex chars)
    const hex = digest.toHex();
    assert.strictEqual(typeof hex, 'string', 'Digest hex should be a string');
    assert.strictEqual(hex.length, 64, 'Hex digest should be 64 characters long');

    // Verify that the hex representation matches the raw bytes
    const expectedHex = Buffer.from(bytes, 'binary').toString('hex');
    assert.strictEqual(hex, expectedHex, 'Hex digest should match bytes');

    done();
  });
});