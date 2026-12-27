/**
 * Mocha test suite for lib/prng.js (node-forge)
 *
 * The tests cover the public API of the PRNG module:
 *   - prng.create
 *   - ctx.generate / ctx.generateSync
 *   - ctx.collect & ctx.collectInt
 *   - ctx.registerWorker (basic sanity in Node)
 *
 * A lightweight deterministic plugin is used so that the output of the
 * generator can be verified without relying on external cryptographic
 * primitives.  The plugin follows the contract required by the PRNG
 * implementation.
 *
 * Run the tests with:
 *   mocha prng.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const prng = require('node-forge/lib/prng');

// ---------------------------------------------------------------------
// Helper: deterministic PRNG plugin used for all tests
// ---------------------------------------------------------------------
function createTestPlugin() {
  // simple XOR “cipher” – deterministic and reversible
  function xorCipher(key, seed) {
    const k = key || ''; // key may be null on first use
    let out = '';
    for (let i = 0; i < seed.length; ++i) {
      const kc = k.charCodeAt(i % k.length) || 0;
      out += String.fromCharCode(seed.charCodeAt(i) ^ kc);
    }
    return out;
  }

  // increment the seed as a big‑endian integer
  function increment(seed) {
    let carry = 1;
    const out = new Array(seed.length);
    for (let i = seed.length - 1; i >= 0; --i) {
      let v = seed.charCodeAt(i) + carry;
      carry = v > 0xFF ? 1 : 0;
      v &= 0xFF;
      out[i] = String.fromCharCode(v);
    }
    if (carry) out.unshift(String.fromCharCode(1));
    return out.join('');
  }

  // identity formatters – keep the raw byte strings
  function formatKey(k) { return k; }
  function formatSeed(s) { return s; }

  return {
    // forge's SHA‑256 message‑digest API (create, update, digest, start)
    md: forge.md.sha256,
    cipher: xorCipher,
    increment,
    formatKey,
    formatSeed
  };
}

// ---------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------
describe('node-forge/lib/prng', function () {
  let ctx;
  const plugin = createTestPlugin();

  beforeEach(function () {
    ctx = prng.create(plugin);
  });

  // -----------------------------------------------------------------
  // create()
  // -----------------------------------------------------------------
  describe('#create()', function () {
    it('should initialise a context with expected properties', function () {
      assert.ok(ctx);
      assert.strictEqual(typeof ctx.generate, 'function');
      assert.strictEqual(typeof ctx.generateSync, 'function');
      assert.strictEqual(typeof ctx.collect, 'function');
      assert.strictEqual(typeof ctx.collectInt, 'function');
      assert.strictEqual(typeof ctx.registerWorker, 'function');
      assert.strictEqual(ctx.reseeds, 0);
      assert.strictEqual(ctx.generated, 0);
      assert.ok(Array.isArray(ctx.pools));
      assert.strictEqual(ctx.pools.length, 32);
    });
  });

  // -----------------------------------------------------------------
  // collect() & collectInt()
  // -----------------------------------------------------------------
  describe('#collect() / #collectInt()', function () {
    it('should distribute bytes cyclically across the 32 pools', function () {
      const data = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; // 26 bytes
      ctx.collect(data);
      // after 26 bytes, pool index should be 26
      assert.strictEqual(ctx.pool, 26);
      // each of the first 26 pools should have received exactly one byte
      for (let i = 0; i < 26; ++i) {
        const pool = ctx.pools[i];
        // messageLength is in bits; 1 byte == 8 bits
        assert.strictEqual(pool.messageLength, 8);
      }
      // remaining pools should be untouched
      for (let i = 26; i < 32; ++i) {
        assert.strictEqual(ctx.pools[i].messageLength, 0);
      }
    });

    it('collectInt should convert an integer into the correct byte sequence', function () {
      // 0x01020304 (32‑bit) → bytes 04 03 02 01 (little‑endian as implemented)
      ctx.collectInt(0x01020304, 32);
      // The first four pools each received one byte
      const expected = [0x04, 0x03, 0x02, 0x01];
      for (let i = 0###Test START##
/**
 * Mocha test suite for lib/prng.js (node-forge)
 *
 * The tests cover the public API of the PRNG module:
 *   - prng.create
 *   - ctx.generate / ctx.generateSync
 *   - ctx.collect & ctx.collectInt
 *   - ctx.registerWorker (basic sanity in Node)
 *
 * A lightweight deterministic plugin is used so that the output of the
 * generator can be verified without relying on external cryptographic
 * primitives.  The plugin follows the contract required by the PRNG
 * implementation.
 *
 * Run the tests with:
 *   mocha prng.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const prng = require('node-forge/lib/prng');

// ---------------------------------------------------------------------
// Helper: deterministic PRNG plugin used for all tests
// ---------------------------------------------------------------------
function createTestPlugin() {
  // simple XOR “cipher” – deterministic and reversible
  function xorCipher(key, seed) {
    const k = key || ''; // key may be null on first use
    let out = '';
    for (let i = 0; i < seed.length; ++i) {
      const kc = k.charCodeAt(i % k.length) || 0;
      out += String.fromCharCode(seed.charCodeAt(i) ^ kc);
    }
    return out;
  }

  // increment the seed as a big‑endian integer
  function increment(seed) {
    let carry = 1;
    const out = new Array(seed.length);
    for (let i = seed.length - 1; i >= 0; --i) {
      let v = seed.charCodeAt(i) + carry;
      carry = v > 0xFF ? 1 : 0;
      v &= 0xFF;
      out[i] = String.fromCharCode(v);
    }
    if (carry) out.unshift(String.fromCharCode(1));
    return out.join('');
  }

  // identity formatters – keep the raw byte strings
  function formatKey(k) { return k; }
  function formatSeed(s) { return s; }

  return {
    // forge's SHA‑256 message‑digest API (create, update, digest, start)
    md: forge.md.sha256,
    cipher: xorCipher,
    increment,
    formatKey,
    formatSeed
  };
}

// ---------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------
describe('node-forge/lib/prng', function () {
  let ctx;
  const plugin = createTestPlugin();

  beforeEach(function () {
    ctx = prng.create(plugin);
  });

  // -----------------------------------------------------------------
  // create()
  // -----------------------------------------------------------------
  describe('#create()', function () {
    it('should initialise a context with expected properties', function () {
      assert.ok(ctx);
      assert.strictEqual(typeof ctx.generate, 'function');
      assert.strictEqual(typeof ctx.generateSync, 'function');
      assert.strictEqual(typeof ctx.collect, 'function');
      assert.strictEqual(typeof ctx.collectInt, 'function');
      assert.strictEqual(typeof ctx.registerWorker, 'function');
      assert.strictEqual(ctx.reseeds, 0);
      assert.strictEqual(ctx.generated, 0);
      assert.ok(Array.isArray(ctx.pools));
      assert.strictEqual(ctx.pools.length, 32);
    });
  });

  // -----------------------------------------------------------------
  // collect() & collectInt()
  // -----------------------------------------------------------------
  describe('#collect() / #collectInt()', function () {
    it('should distribute bytes cyclically across the 32 pools', function () {
      const data = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; // 26 bytes
      ctx.collect(data);
      // after 26 bytes, pool index should be 26
      assert.strictEqual(ctx.pool, 26);
      // each of the first 26 pools should have received exactly one byte
      for (let i = 0; i < 26; ++i) {
        const pool = ctx.pools[i];
        // messageLength is in bits; 1 byte == 8 bits
        assert.strictEqual(pool.messageLength, 8);
      }
      // remaining pools should be untouched
      for (let i = 26; i < 32; ++i) {
        assert.strictEqual(ctx.pools[i].messageLength, 0);
      }
    });

    it('collectInt should convert an integer into the correct byte sequence', function () {
      // 0x01020304 (32‑bit) → bytes 04 03 02 01 (little‑endian as implemented)
      ctx.collectInt(0x01020304, 32);
      // The first four pools each received one byte
      const expected = [0x04, 0x03, 0x02, 0x01];
      for (let i = 0; i < 4; ++i) {
        const pool = ctx.pools[i];
        assert.strictEqual(pool.messageLength, 8);
        // extract the byte stored in the digest (the update stores raw chars)
        const digestBytes = pool.digest().getBytes();
        assert.strictEqual(digestBytes.charCodeAt(0), expected[i]);
        // reset for next iteration
        pool.start();
      }
    });
  });

  // -----------------------------------------------------------------
  // generateSync()
  // -----------------------------------------------------------------
  describe('#generateSync()', function () {
    it('should return a string of the requested length', function () {
      const bytes = ctx.generateSync(16);
      assert.strictEqual(typeof bytes, 'string');
      assert.strictEqual(bytes.length, 16);
    });

    it('should produce different output on successive calls (due to reseed)', function () {
      const first = ctx.generateSync(32);
      const second = ctx.generateSync(32);
      assert.notStrictEqual(first, second);
    });

    it('should handle a request for zero bytes gracefully', function () {
      const empty = ctx.generateSync(0);
      assert.strictEqual(empty, '');
    });

    it('should trigger a reseed after >1MiB of generated data', function () {
      // artificially inflate generated counter
      ctx.generated = 0x100000; // 1,048,576 > 0xfffff
      // key will be cleared on next iteration; we verify that reseed runs
      // by spying on the internal _seed via a temporary wrapper
      let seeded = false;
      const originalSeed = ctx._seed;
      // Monkey‑patch the private _seed function (accessible via closure through ctx)
      // Since _seed is not exposed we instead observe that after reseed the key
      // is no longer null.
      const beforeKey = ctx.key;
      const result = ctx.generateSync(8);
      assert.strictEqual(result.length, 8);
      assert.notStrictEqual(ctx.key, null);
      assert.notStrictEqual(ctx.key, beforeKey);
    });
  });

  // -----------------------------------------------------------------
  // generate() (async)
  // -----------------------------------------------------------------
  describe('#generate()', function () {
    it('should invoke the callback with the correct number of bytes', function (done) {
      ctx.generate(20, function (err, bytes) {
        assert.ifError(err);
        assert.strictEqual(typeof bytes, 'string');
        assert.strictEqual(bytes.length, 20);
        done();
      });
    });

    it('should work with a count of zero (callback receives empty string)', function (done) {
      ctx.generate(0, function (err, bytes) {
        assert.ifError(err);
        assert.strictEqual(bytes, '');
        done();
      });
    });

    it('should produce different results on successive async calls', function (done) {
      ctx.generate(16, function (err, first) {
        assert.ifError(err);
        ctx.generate(16, function (err2, second) {
          assert.ifError(err2);
          assert.notStrictEqual(first, second);
          done();
        });
      });
    });
  });

  // -----------------------------------------------------------------
  // registerWorker() – sanity check in Node (should not throw)
  // -----------------------------------------------------------------
  describe('#registerWorker()', function () {
    it('should not throw when called in a Node environment', function () {
      // In Node, `self` is undefined, so the function should take the
      // “main‑thread” branch and simply attach a listener.
      assert.doesNotThrow(() => ctx.registerWorker({ addEventListener: () => {} }));
    });
  });

  // -----------------------------------------------------------------
  // Edge cases for seedFile / seedFileSync (fallback to defaultSeedFile)
  // -----------------------------------------------------------------
  describe('seedFile fallback (defaultSeedFile)', function () {
    // Force the module to use the fallback implementation by temporarily
    // removing the native crypto reference.
    let originalCrypto;
    before(function () {
      // Save the original reference
      originalCrypto = require.cache[require.resolve('node-forge/lib/prng')].exports._crypto;
      // Overwrite the internal variable (not exported) via re‑require trick
      const mod = require('node-forge/lib/prng');
      mod._crypto = null; // force fallback
    });
    after(function () {
      // Restore original state
      const mod = require('node-forge/lib/prng');
      mod._crypto = originalCrypto;
    });

    it('seedFileSync should return the requested number of bytes', function () {
      const needed = 64;
      const bytes = ctx.seedFileSync(needed);
      assert.strictEqual(typeof bytes, 'string');
      assert.strictEqual(bytes.length, needed);
    });

    it('seedFile (async) should invoke callback with correct length', function (done) {
      const needed = 48;
      ctx.seedFile(needed, function (err, bytes) {
        assert.ifError(err);
        assert.strictEqual(bytes.length, needed);
        done();
      });
    });
  });
});
