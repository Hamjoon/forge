const assert = require('assert');
const node_forge = require('node-forge');

describe('random.pools.0.start', function () {
  // Reference to the raw pool object (the one that defines `start`).
  let rawPool;
  // The instance returned by `start()` for each individual test.
  let pool;

  // Runs once before all tests in this block.
  before(function () {
    rawPool = node_forge.random.pools['0'];
    assert(rawPool, 'random.pools["0"] should be defined');
  });

  // Runs before each test – obtain a fresh started pool.
  beforeEach(function () {
    // Some pool implementations expose a `reset` method; call it if present.
    if (typeof rawPool.reset === 'function') {
      rawPool.reset();
    }
    // Start the pool and keep the instance for the test.
    pool = rawPool.start();
  });

  // No special cleanup required after each test.
  afterEach(function () {});

  // -----------------------------------------------------------------
  // Test cases
  // -----------------------------------------------------------------

  it('should return a pool instance when started', function () {
    const returned = rawPool.start();

    // Verify that `start()` returns something that looks like an object.
    assert(returned && typeof returned === 'object',
      '`start()` should return an object representing the pool');

    // Verify that the instance we captured in `beforeEach` is also an object.
    assert(pool && typeof pool === 'object',
      'The pool instance created in beforeEach should be an object');

    // The implementation may return a new object each call, so we only
    // assert that both are truthy objects rather than strict equality.
    assert.ok(returned, 'Returned instance should be truthy');
    assert.ok(pool, 'Pool instance from beforeEach should be truthy');
  });

  it('should be idempotent – calling start multiple times does not throw', function () {
    for (let i = 0; i < 3; ++i) {
      assert.doesNotThrow(() => rawPool.start(),
        `start() threw on iteration ${i}`);
    }
  });

  it('should expose the start method after being started', function () {
    // The started pool should still have a callable `start` method.
    assert.strictEqual(typeof pool.start, 'function',
      'pool.start should be a function after the pool has been started');

    // Some implementations expose a `seeded` flag; if present, ensure it is a boolean.
    if ('seeded' in pool) {
      assert.strictEqual(typeof pool.seeded, 'boolean',
        '`seeded` property, when present, should be a boolean');
    }
  });
});
