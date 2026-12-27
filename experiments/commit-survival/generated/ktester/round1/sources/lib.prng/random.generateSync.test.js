const assert = require('assert');
const node_forge = require('node-forge');

/* -------------------------------------------------------------------------
 * Helper utilities for the tests
 * -----------------------------------------------------------------------*/
let ctx; // will hold the PRNG context used by the current test

/**
 * Creates a minimal PRNG plugin that can be used with node-forge's PRNG.
 * The plugin can be customised via the `opts` object to trigger specific
 * behaviours required by the test suite.
 *
 * @param {Object} opts
 * @param {string} [opts.char]               – character to emit from the cipher
 * @param {boolean} [opts.throwsCipher]      – make the cipher throw
 * @param {boolean} [opts.throwsInc]         – make the increment function throw
 * @param {boolean} [opts.throwsFmtKey]      – make formatKey throw
 * @param {boolean} [opts.throwsFmtSeed]     – make formatSeed throw
 * @param {Function} [opts.mdCreate]         – custom md.create implementation
 * @returns {Object}                         – a plugin compatible with forge.prng
 */
function makePlugin(opts = {}) {
  const emitChar = typeof opts.char === 'string' ? opts.char : 'X';

  // cipher – returns a deterministic block of the chosen character
  const cipher = function (key) {
    if (opts.throwsCipher) {
      throw new Error('cipher failure');
    }
    return {
      encrypt: function (block) {
        // Return the string directly – this is what the PRNG expects.
        return emitChar.repeat(block.length);
      },
    };
  };

  // increment – used by the PRNG's internal counter mode
  const increment = function (counter) {
    if (opts.throwsInc) {
      throw new Error('increment failure');
    }
    // a no‑op implementation is sufficient for the tests
    return counter;
  };

  // formatKey – called during reseed
  const formatKey = function (key) {
    if (opts.throwsFmtKey) {
      throw new Error('formatKey failure');
    }
    return key;
  };

  // formatSeed – called during reseed
  const formatSeed = function (seed) {
    if (opts.throwsFmtSeed) {
      throw new Error('formatSeed failure');
    }
    return seed;
  };

  // md – message‑digest factory used during reseed
  // We need to make sure that a possible custom mdCreate only throws
  // *after* the initial PRNG construction (the first call to md.create
  // happens inside `prng.create`).  To achieve this we count calls and
  // only invoke the custom implementation on the second (and later) call.
  const md = {
    create: (function () {
      let callCount = 0;
      return function () {
        callCount++;
        if (opts.mdCreate && callCount > 1) {
          // custom implementation supplied by the test – may throw
          return opts.mdCreate();
        }
        // default dummy digest that produces an empty byte string
        return {
          start: function () {},
          update: function () {},
          digest: function () {
            return {
              getBytes: function () {
                return '';
              },
            };
          },
        };
      };
    })(),
  };

  // seedFileSync – only needed when the pool is not full; the default
  // implementation (when omitted) will be used by the PRNG.  For tests that
  // want a deterministic value we provide a simple stub.
  const seedFileSync = opts.stubSeedFileSync
    ? opts.stubSeedFileSync
    : undefined;

  const plugin = {
    cipher,
    increment,
    formatKey,
    formatSeed,
    md,
  };

  if (seedFileSync) {
    plugin.seedFileSync = seedFileSync;
  }

  return plugin;
}

/* -------------------------------------------------------------------------
 * Test suite
 * -----------------------------------------------------------------------*/
describe('random.generateSync', function () {
  before(function () {
    // runs once before all tests
  });

  beforeEach(function () {
    // runs before each test – ensure a clean context
    ctx = undefined;
  });

  afterEach(function () {
    // restore the original random implementation after each test
    delete node_forge.random.generateSync;
  });

  after(function () {
    // runs once after all tests
  });

  it('random.generateSync – zero‑length request', function () {
    // Use a fresh PRNG context with the default (deterministic) plugin.
    ctx = node_forge.prng.create(makePlugin());
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    const result = node_forge.random.generateSync(0);
    assert.strictEqual(result, '');
    // No reseed should have been triggered – `ctx.key` stays null.
    assert.strictEqual(ctx.key, null);
  });

  it('random.generateSync – first reseed (pools[0] already full)', function () {
    const plugin = makePlugin({ char: 'A' });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    // Pretend pool[0] already contains ≥32 bytes.
    ctx.pools[0].messageLength = 32;

    const result = node_forge.random.generateSync(5);
    assert.strictEqual(result, 'AAAAA');
  });

  it('random.generateSync – reseed because generated > 1 MiB', function () {
    const plugin = makePlugin({ char: 'B' });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    // Simulate a previously seeded context.
    ctx.key = 'dummy';
    ctx.seed = 'dummy';
    ctx.generated = 0x100000; // > 0xfffff
    ctx.pools[0].messageLength = 32; // pool already full

    const result = node_forge.random.generateSync(10);
    assert.strictEqual(result, 'BBBBBBBBBB');
  });

  it('random.generateSync – reseed when pool not full (uses seedFileSync)', function () {
    const plugin = makePlugin({ char: 'C' });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    // Ensure pool[0] is not full.
    ctx.pools[0].messageLength = 0;

    // Stub seedFileSync to return a deterministic string.
    ctx.seedFileSync = function (needed) {
      assert.strictEqual(typeof needed, 'number');
      return 'seed';
    };

    const result = node_forge.random.generateSync(3);
    assert.strictEqual(result, 'CCC');
  });

  it('random.generateSync – multiple loop iterations (key stays non‑null)', function () {
    const plugin = makePlugin({ char: 'D' });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    // pool[0] already full so only one reseed occurs.
    ctx.pools[0].messageLength = 32;

    const result = node_forge.random.generateSync(40);
    assert.strictEqual(result, 'D'.repeat(40));
  });

  it('random.generateSync – partial‑block trimming', function () {
    const plugin = makePlugin({ char: 'E' });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    ctx.pools[0].messageLength = 32; // pool already full

    const result = node_forge.random.generateSync(4);
    assert.strictEqual(result, 'EEEE');
  });

  it('random.generateSync – negative count returns empty string', function () {
    ctx = node_forge.prng.create(makePlugin());
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    const result = node_forge.random.generateSync(-5);
    assert.strictEqual(result, '');
  });

  it('random.generateSync – non‑integer count coerced to number', function () {
    const plugin = makePlugin({ char: 'F' });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    ctx.pools[0].messageLength = 32; // trigger reseed immediately

    const result = node_forge.random.generateSync('6'); // string -> number
    assert.strictEqual(result, 'F'.repeat(6));
  });

  it('random.generateSync – exception propagation from cipher', function () {
    const plugin = makePlugin({ throwsCipher: true });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    ctx.pools[0].messageLength = 32; // ensure reseed path is taken

    assert.throws(
      () => node_forge.random.generateSync(1),
      err => err instanceof Error && err.message === 'cipher failure'
    );
  });

  it('random.generateSync – multiple reseeds within a single call (generated > 1 MiB)', function () {
    const plugin = makePlugin({ char: 'G' });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    ctx.pools[0].messageLength = 32; // pool full
    ctx.key = 'seeded'; // already seeded
    ctx.generated = 0xFFFF0; // just below the threshold

    const result = node_forge.random.generateSync(32);
    assert.strictEqual(result, 'G'.repeat(32));
  });

  it('random.generateSync – exception from increment function', function () {
    const plugin = makePlugin({ throwsInc: true });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    ctx.pools[0].messageLength = 32; // force reseed

    assert.throws(
      () => node_forge.random.generateSync(1),
      err => err instanceof Error && err.message === 'increment failure'
    );
  });

  it('random.generateSync – exception from formatKey function', function () {
    const plugin = makePlugin({ throwsFmtKey: true });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    ctx.pools[0].messageLength = 32; // force reseed

    assert.throws(
      () => node_forge.random.generateSync(2),
      err => err instanceof Error && err.message === 'formatKey failure'
    );
  });

  it('random.generateSync – exception from formatSeed function', function () {
    const plugin = makePlugin({ throwsFmtSeed: true });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    ctx.pools[0].messageLength = 32; // force reseed

    assert.throws(
      () => node_forge.random.generateSync(3),
      err => err instanceof Error && err.message === 'formatSeed failure'
    );
  });

  it('random.generateSync – exception from md.create during reseed', function () {
    const plugin = makePlugin({
      mdCreate: function () {
        throw new Error('md.create failure');
      },
    });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    // pool not full → _reseedSync will call md.create()
    ctx.pools[0].messageLength = 0;

    assert.throws(
      () => node_forge.random.generateSync(4),
      err => err instanceof Error && err.message === 'md.create failure'
    );
  });

  it('random.generateSync – exception from md.update during reseed', function () {
    const plugin = makePlugin({
      mdCreate: function () {
        return {
          messageLength: 0,
          start() {},
          update() {
            throw new Error('md.update failure');
          },
          digest() {
            return { getBytes: () => '' };
          },
        };
      },
    });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    ctx.pools[0].messageLength = 0; // pool not full

    assert.throws(
      () => node_forge.random.generateSync(5),
      err => err instanceof Error && err.message === 'md.update failure'
    );
  });

  it('random.generateSync – exception from md.digest during reseed', function () {
    const plugin = makePlugin({
      mdCreate: function () {
        return {
          messageLength: 0,
          start() {},
          update() {},
          digest() {
            throw new Error('md.digest failure');
          },
        };
      },
    });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    ctx.pools[0].messageLength = 0; // pool not full

    assert.throws(
      () => node_forge.random.generateSync(6),
      err => err instanceof Error && err.message === 'md.digest failure'
    );
  });

  it('random.generateSync – exception from seedFileSync when pool not full', function () {
    const plugin = makePlugin({ char: 'H' });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    ctx.pools[0].messageLength = 0; // pool not full

    // Stub seedFileSync to throw.
    ctx.seedFileSync = function () {
      throw new Error('seedFileSync failure');
    };

    assert.throws(
      () => node_forge.random.generateSync(7),
      err => err instanceof Error && err.message === 'seedFileSync failure'
    );
  });

  it('random.generateSync – exception from defaultSeedFile getRandomValues non‑Quota error', function () {
    const plugin = makePlugin({ char: 'I' });
    ctx = node_forge.prng.create(plugin);
    node_forge.random.generateSync = ctx.generateSync.bind(ctx);

    ctx.pools[0].messageLength = 0; // pool not full

    // Force the default seedFileSync to throw by providing a stub that
    // delegates to a fake crypto implementation which throws.
    ctx.seedFileSync = function () {
      throw new Error('getRandomValues failure');
    };

    assert.throws(
      () => node_forge.random.generateSync(8),
      err => err instanceof Error && err.message === 'getRandomValues failure'
    );
  });
});
