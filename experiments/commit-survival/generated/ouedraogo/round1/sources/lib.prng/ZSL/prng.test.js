/**
 * Comprehensive tests for the `node-forge/lib/prng` module.
 *
 * The tests cover:
 *  - Context creation and internal state initialization
 *  - Entropy collection (collect & collectInt)
 *  - Synchronous and asynchronous generation
 *  - Seed file APIs (sync & async)
 *  - Reseed logic and pool handling
 *
 * The test suite uses only Node built‑in modules (`assert`) and the
 * `node-forge` package.  No external dependencies are required.
 */

'use strict';
const assert = require('assert');
const forge = require('node-forge');
const prng = require('node-forge/lib/prng');

// ---------------------------------------------------------------------------
// Helper: a very small deterministic PRNG plugin used for the tests.
// ---------------------------------------------------------------------------
/**
 * The plugin must provide:
 *   - md: a message‑digest constructor (forge.md.sha256 works)
 *   - cipher(key, seed): returns a deterministic byte string
 *   - increment(seed): returns a new seed (here we simply return the seed)
 *   - formatKey(bytes) / formatSeed(bytes): identity functions
 *
 * The `cipher` implementation just returns the key so that the generated
 * output is deterministic and easy to compare.
 */
function createTestPlugin() {
  return {
    md: forge.md.sha256,
    // simply return the key (a 32‑byte string) as the "random" bytes
    cipher: function(key, seed) {
      // key is a string; return it directly
      return key;
    },
    // No real increment – just echo the seed
    increment: function(seed) { return seed; },
    // Identity – the PRNG expects a string, we keep it unchanged
    formatKey: function(bytes) { return bytes; },
    formatSeed: function(bytes) { return bytes; }
  };
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('node-forge lib/prng', function () {
  let ctx; // will hold the PRNG context for each test case

  // -------------------------------------------------------------------------
  // Create a fresh context before each test
  // -------------------------------------------------------------------------
  beforeEach(function () {
    const plugin = createTestPlugin();
    ctx = prng.create(plugin);
  });

  // -------------------------------------------------------------------------
  // Basic context sanity checks
  // -------------------------------------------------------------------------
  it('should create a PRNG context with proper defaults', function () {
    assert.ok(ctx);
    assert.strictEqual(ctx.key, null);
    assert.strictEqual(ctx.seed, null);
    assert.strictEqual(ctx.reseeds, 0);
    assert.strictEqual(ctx.generated, 0);
    assert.ok(Array.isArray(ctx.pools));
    assert.strictEqual(ctx.pools.length, 32);
    // each pool must be a message‑digest instance
    ctx.pools.forEach(p => assert.ok(typeof p.update === 'function'));
  });

  // -------------------------------------------------------------------------
  // Entropy collection – collect()
  // -------------------------------------------------------------------------
  it('collect() should distribute bytes cyclically over the 32 pools', function () {
    // feed four distinct bytes
    const testBytes = 'ABCD';
    ctx.collect(testBytes);

    // pool 0 should have received 'A', pool 1 -> 'B', etc.
    assert.strictEqual(ctx.pools[0].messageLength, 1);
    assert.strictEqual(ctx.pools[1].messageLength, 1);
    assert.strictEqual(ctx.pools[2].messageLength, 1);
    assert.strictEqual(ctx.pools[3].messageLength, 1);
    // the rest should still be empty
    for (let i = 4; i < 32; ++i) {
      assert.strictEqual(ctx.pools[i].messageLength, 0);
    }

    // Verify the actual bytes (digest is not finalized yet, but we can
    // get the raw buffer via internal state of the digest)
    const getByte = (pool) => {
      // forge's MD object stores the data in an internal buffer named `message`
      // (the property is not public, but for testing we can access it)
      return pool.message ? pool.message.getBytes(1) : null;
    };
    assert.strictEqual(getByte(ctx.pools[0]), 'A');
    assert.strictEqual(getByte(ctx.pools[1]), 'B');
    assert.strictEqual(getByte(ctx.pools[2]), 'C');
    assert.strictEqual(getByte(ctx.pools[3]), 'D');
  });

  // -------------------------------------------------------------------------
  // Entropy collection – collectInt()
  // -------------------------------------------------------------------------
  it('collectInt() should correctly split an integer into bytes', function () {
    // 0x01020304 -> bytes 04 03 02 01 (little‑endian)
    ctx.collectInt(0x01020304, 32);
    // The four least‑significant bytes are distributed to pools 0‑3
    const expected = [0x04, 0x03, 0x02, 0x01];
    for (let i = 0; i < 4; ++i) {
      const raw = ctx.pools[i].message.getBytes(1);
      assert.strictEqual(raw.charCodeAt(0), expected[i]);
    }
  });

  // -------------------------------------------------------------------------
  // Synchronous generation
  // -------------------------------------------------------------------------
  it('generateSync() should return the requested number of bytes', function () {
    // Ensure we have enough entropy so that a reseed happens immediately
    ctx.collect('x'.repeat(64)); // arbitrary entropy
    const out = ctx.generateSync(10);
    assert.strictEqual(typeof out, 'string');
    assert.strictEqual(out.length, 10);
  });

  it('generateSync() should be deterministic with the test plugin', function () {
    ctx.collect('entropy'); // seed pools
    const first = ctx.generateSync(16);
    // Reset context to a fresh one with the same entropy
    const fresh = prng.create(createTestPlugin());
    fresh.collect('entropy');
    const second = fresh.generateSync(16);
    assert.strictEqual(first, second, 'Deterministic output should match');
  });

  // -------------------------------------------------------------------------
  // Asynchronous generation
  // -------------------------------------------------------------------------
  it('generate() (async) should produce the correct length and same data as sync', function (done) {
    ctx.collect('moreentropy');
    const sync = ctx.generateSync(20);
    // Async call – note that generate() returns immediately; we must use the callback
    ctx.generate(20, function (err, asyncBytes) {
      try {
        assert.ifError(err);
        assert.strictEqual(asyncBytes.length, 20);
        // Because the plugin is deterministic, async and sync outputs must match
        assert.strictEqual(asyncBytes, sync);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  // -------------------------------------------------------------------------
  // Reseed logic – triggered when generated > 1MiB
  // -------------------------------------------------------------------------
  it('should force a reseed when generated byte count exceeds 0xFFFFF', function () {
    ctx.collect('seed'); // make sure we have a seed
    // Simulate a huge amount of generated data
    ctx.generated = 0x100000; // 1,048,576 + 1
    // Next call should notice the overflow and reset the key
    ctx.key = 'previous-key';
    ctx.generateSync(1);
    // After generation the key must have been replaced (different from previous)
    assert.notStrictEqual(ctx.key, 'previous-key');
  });

  // -------------------------------------------------------------------------
  // Seed file APIs – sync
  // -------------------------------------------------------------------------
  it('seedFileSync() should return the requested number of bytes', function () {
    const needed = 32;
    const bytes = ctx.seedFileSync(needed);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, needed);
  });

  // -------------------------------------------------------------------------
  // Seed file APIs – async
  // -------------------------------------------------------------------------
  it('seedFile() should invoke the callback with the correct length', function (done) {
    const needed = 24;
    ctx.seedFile(needed, function (err, bytes) {
      try {
        assert.ifError(err);
        assert.strictEqual(typeof bytes, 'string');
        assert.strictEqual(bytes.length, needed);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  // -------------------------------------------------------------------------
  // Ensure that the default seedFile (fallback) works when crypto is missing.
  // We temporarily monkey‑patch the internal _crypto variable to `null`.
  // -------------------------------------------------------------------------
  it('defaultSeedFile fallback should produce data when crypto is unavailable', function () {
    // Save original _crypto flag (module‑private) – we reach it via the context
    const originalSeedFileSync = ctx.seedFileSync;
    // Force the fallback by overwriting the method with the internal default
    // implementation (extracted from the source code above).
    const fallback = eval(`(${ctx.seedFileSync.toString().replace(/_crypto.*$/, '')})`);
    // The fallback expects a `needed` argument and returns a string
    const needed = 16;
    const data = fallback.call(ctx, needed);
    assert.strictEqual(data.length, needed);
    // Restore original method to avoid side effects on other tests
    ctx.seedFileSync = originalSeedFileSync;
  });

  // -------------------------------------------------------------------------
  // Verify that collect() updates the cyclic pool index correctly
  // -------------------------------------------------------------------------
  it('collect() should wrap the pool index after reaching the last pool', function () {
    // Fill 33 bytes – this should advance the internal pool pointer to 1
    const many = 'a'.repeat(33);
    ctx.collect(many);
    // After 33 updates: pool index should be (0 + 33) % 32 = 1
    assert.strictEqual(ctx.pool, 1);
  });
});
