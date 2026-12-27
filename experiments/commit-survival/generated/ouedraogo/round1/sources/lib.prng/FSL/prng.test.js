const assert = require('assert');
const forge = require('node-forge');
const prng = require('node-forge/lib/prng');

/**
 * Simple deterministic plugin used for all tests.
 * - Uses SHA‑256 from forge for the digest API.
 * - `cipher` returns a 16‑byte block that is just the concatenation of
 *   the current key and seed (repeated if necessary). This makes the
 *   output predictable while still exercising the key/seed update logic.
 * - `increment` appends a single zero byte to the seed (very simple counter).
 * - `formatKey` and `formatSeed` are identity functions.
 */
function makeTestPlugin() {
  return {
    md: forge.md,
    cipher: (key, seed) => {
      const src = (key || '') + (seed || '');
      // repeat the source until we have at least 16 bytes
      let out = '';
      while (out.length < 16) out += src;
      return out.slice(0, 16);
    },
    increment: (seed) => (seed || '') + '\x00',
    formatKey: (k) => k,
    formatSeed: (s) => s
  };
}

/**
 * Helper that creates a fresh PRNG context and pre‑seeds it with
 * enough entropy to satisfy the “32‑byte pool” requirement.
 * Four bytes are sufficient because each byte adds 8 bits to the
 * messageLength of a digest.
 */
function createReadyCtx() {
  const ctx = prng.create(makeTestPlugin());
  // feed four bytes to pool[0] (messageLength becomes 32 bits)
  ctx.collect('ABCD');
  return ctx;
}

describe('prng.create', function () {
  it('creates a context with the expected shape', function () {
    const ctx = prng.create(makeTestPlugin());
    assert.ok(ctx);
    assert.strictEqual(typeof ctx.generate, 'function');
    assert.strictEqual(typeof ctx.generateSync, 'function');
    assert.strictEqual(typeof ctx.collect, 'function');
    assert.strictEqual(typeof ctx.collectInt, 'function');
    assert.strictEqual(typeof ctx.registerWorker, 'function');
    assert.ok(Array.isArray(ctx.pools));
    assert.strictEqual(ctx.pools.length, 32);
  });
});

describe('entropy collection', function () {
  it('collect distributes bytes cyclically across pools', function () {
    const ctx = prng.create(makeTestPlugin());
    // two bytes → pools[0] and pools[1] get one byte each
    ctx.collect('AB');
    assert.strictEqual(ctx.pool, 2);
    // verify that the first two pools have non‑zero messageLength
    assert.ok(ctx.pools[0].messageLength > 0);
    assert.ok(ctx.pools[1].messageLength > 0);
    // the remaining pools should still be empty
    for (let i = 2; i < 32; ++i) {
      assert.strictEqual(ctx.pools[i].messageLength, 0);
    }
  });

  it('collectInt converts an integer to little‑endian bytes and distributes them', function () {
    const ctx = prng.create(makeTestPlugin());
    // 0x1234 (16‑bit) should become bytes 0x34, 0x12
    ctx.collectInt(0x1234, 16);
    assert.strictEqual(ctx.pool, 2);
    // Extract the raw bytes from the first two pools' digests
    const d0 = ctx.pools[0].digest().getBytes();
    const d1 = ctx.pools[1].digest().getBytes();
    assert.strictEqual(d0.charCodeAt(0), 0x34);
    assert.strictEqual(d1.charCodeAt(0), 0x12);
  });
});

describe('synchronous generation', function () {
  it('generateSync returns the requested number of bytes', function () {
    const ctx = createReadyCtx();
    const out = ctx.generateSync(10);
    assert.strictEqual(out.length, 10);
  });

  it('generateSync returns an empty string when count is 0', function () {
    const ctx = createReadyCtx();
    const out = ctx.generateSync(0);
    assert.strictEqual(out, '');
  });

  it('multiple generateSync calls use fresh keys (no key reuse)', function () {
    const ctx = createReadyCtx();
    const first = ctx.generateSync(8);
    const second = ctx.generateSync(8);
    // Because the key is reset after each call, the two outputs must differ
    assert.notStrictEqual(first, second);
  });

  it('forces reseed when generated data exceeds 1 MiB', function () {
    const ctx = createReadyCtx();
    // Simulate having already generated > 0xfffff bytes
    ctx.generated = 0x100000;
    // The next generateSync should notice the overflow and reset the key
    // (the internal `_reseedSync` will be called). We verify that it still
    // returns the correct length.
    const out = ctx.generateSync(5);
    assert.strictEqual(out.length, 5);
  });
});

describe('asynchronous generation', function () {
  it('generate returns the requested number of bytes via callback', function (done) {
    const ctx = createReadyCtx();
    ctx.generate(7, (err, bytes) => {
      assert.ifError(err);
      assert.strictEqual(bytes.length, 7);
      done();
    });
  });

  it('generate works when the context needs a reseed', function (done) {
    // Create a fresh context with **no** pre‑seeded entropy.
    const ctx = prng.create(makeTestPlugin());
    // The first generate call will trigger the async reseed path.
    ctx.generate(4, (err, bytes) => {
      assert.ifError(err);
      assert.strictEqual(bytes.length, 4);
      done();
    });
  });

  it('generate propagates errors from the seedFile', function (done) {
    const faultyCtx = prng.create(makeTestPlugin());
    // Override seedFile to force an error.
    faultyCtx.seedFile = (needed, cb) => cb(new Error('seed failure'));
    faultyCtx.generate(3, (err, bytes) => {
      assert(err instanceof Error);
      assert.strictEqual(err.message, 'seed failure');
      assert.strictEqual(bytes, undefined);
      done();
    });
  });
});

describe('registerWorker (basic sanity)', function () {
  it('registerWorker sets a custom seedFile when called from the worker side (self)', function () {
    const ctx = prng.create(makeTestPlugin());
    // Simulate the “worker” environment by passing the global `self`.
    // In Node, `self` is undefined, so we create a dummy object.
    const dummySelf = {};
    ctx.registerWorker(dummySelf);
    // After registration, the context must still have a seedFile function.
    assert.strictEqual(typeof ctx.seedFile, 'function');
  });
});
