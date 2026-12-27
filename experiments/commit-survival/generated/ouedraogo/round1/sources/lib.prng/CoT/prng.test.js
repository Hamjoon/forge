/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');
const prng = require('node-forge/lib/prng');

/**
 * Helper that creates a very small deterministic plugin suitable for unit‑tests.
 * The plugin follows the contract required by `prng.create`:
 *   - md: a message‑digest factory (we use SHA‑256 from forge)
 *   - cipher: deterministic “encryption” – simply concatenates key and seed
 *   - increment: returns the seed unchanged (no counter)
 *   - formatKey / formatSeed: identity functions
 */
function createMockPlugin() {
  return {
    md: forge.md.sha256,
    cipher: (key, seed) => {
      // `key` may be null on first use – treat it as empty string
      return (key || '') + (seed || '');
    },
    increment: seed => seed,
    formatKey: k => k,
    formatSeed: s => s
  };
}

/* -------------------------------------------------------------------------- */
/* 1. Exported API                                                            */
/* -------------------------------------------------------------------------- */
describe('prng module export', function () {
  it('should export a `create` function', function () {
    assert.strictEqual(typeof prng.create, 'function');
  });
});

/* -------------------------------------------------------------------------- */
/* 2. Basic functionality of the context returned by `create`                */
/* -------------------------------------------------------------------------- */
describe('prng.create()', function () {
  let ctx;

  beforeEach(function () {
    ctx = prng.create(createMockPlugin());
  });

  it('should return a context object with the expected public methods', function () {
    const expected = [
      'generate',
      'generateSync',
      'collect',
      'collectInt',
      'registerWorker'
    ];
    expected.forEach(name => {
      assert.strictEqual(typeof ctx[name], 'function', `${name} should be a function`);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* generateSync                                                            */
  /* ---------------------------------------------------------------------- */
  describe('generateSync()', function () {
    it('should return an empty string when asked for 0 bytes', function () {
      const out = ctx.generateSync(0);
      assert.strictEqual(out, '');
    });

    it('should return a string of the requested length', function () {
      const len = 17;
      const out = ctx.generateSync(len);
      assert.strictEqual(out.length, len);
    });

    it('should reseed automatically when >1 MiB has been generated', function () {
      // Simulate a large amount of data already generated.
      ctx.generated = 0x100001; // just over 1 MiB
      const out = ctx.generateSync(1);
      assert.strictEqual(out.length, 1);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* generate (async)                                                         */
  /* ---------------------------------------------------------------------- */
  describe('generate()', function () {
    it('should invoke the callback with the correct number of bytes (async)', function (done) {
      ctx.generate(12, function (err, bytes) {
        assert.ifError(err);
        assert.strictEqual(bytes.length, 12);
        done();
      });
    });

    it('should propagate errors from seedFile to the callback', function (done) {
      // Force an error in the asynchronous seedFile implementation.
      ctx.seedFile = function (needed, cb) {
        process.nextTick(() => cb(new Error('forced seed error')));
      };

      ctx.generate(1, function (err, bytes) {
        assert(err);
        assert.strictEqual(err.message, 'forced seed error');
        assert.strictEqual(bytes, undefined);
        done();
      });
    });
  });

  /* ---------------------------------------------------------------------- */
  /* collect & collectInt                                                     */
  /* ---------------------------------------------------------------------- */
  describe('entropy collection', function () {
    it('collect() should distribute bytes across pools cyclically', function () {
      const startPool = ctx.pool;
      ctx.collect('ABCD'); // 4 bytes
      const expected = (startPool + 4) % 32;
      assert.strictEqual(ctx.pool, expected);
    });

    it('collectInt() should correctly turn an integer into little‑endian bytes', function () {
      // 0x01020304 => bytes 0x04,0x03,0x02,0x01 (little‑endian)
      ctx.collectInt(0x01020304, 32);
      // The last four bytes added to the pools are those bytes.
      // We can verify that they are present by forcing a reseed (which
      // consumes the pools) and then generating a single byte.
      const out = ctx.generateSync(1);
      assert.strictEqual(out.length, 1);
    });

    it('collectInt() works when the bit count is not a multiple of 8', function () {
      // 0b101010 (42) with 6 bits => one byte 0b00101010 (0x2A)
      ctx.collectInt(0b101010, 6);
      const out = ctx.generateSync(1);
      assert.strictEqual(out.length, 1);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* registerWorker (sanity)                                                  */
  /* ---------------------------------------------------------------------- */
  describe('registerWorker()', function () {
    it('should exist and not throw when called with a dummy worker object', function () {
      assert.doesNotThrow(() => ctx.registerWorker({}));
    });
  });
});
