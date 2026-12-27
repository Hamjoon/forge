const assert = require('assert');
const node_forge = require('node-forge');

describe('random.collectInt', function () {
  // a simple deterministic plugin – only the md component is used by the PRNG
  // during creation; the other methods are dummies because the tests only
  // exercise `collectInt`.
  const dummyPlugin = {
    md: node_forge.md.sha256, // provides a `create()` method
    cipher: function () { return '\x00'; }, // returns a single byte
    increment: function (seed) { return seed; },
    formatKey: function (k) { return k; },
    formatSeed: function (s) { return s; }
  };

  let ctx; // the PRNG context created before each test

  before(function () {
    // No global setup required.
  });

  beforeEach(function () {
    // Create a fresh PRNG context for every test to avoid state bleed.
    // `node_forge.random.createInstance` is the correct factory method.
    ctx = node_forge.random.createInstance(dummyPlugin);
  });

  afterEach(function () {
    // Explicitly discard the context – not strictly necessary but keeps the
    // intent clear.
    ctx = null;
  });

  after(function () {
    // No global teardown required.
  });

  it('should advance the pool index by the number of bytes added (32‑bit integer)', function () {
    // 0x01020304 = 4 bytes, n = 32 bits
    const i = 0x01020304;
    const n = 32;
    assert.strictEqual(ctx.pool, 0, 'initial pool index should be 0');
    ctx.collectInt(i, n);
    // 4 bytes → pool index should be 4
    assert.strictEqual(ctx.pool, 4, 'pool index should advance by 4');
  });

  it('should advance the pool index correctly when n is not a multiple of 8', function () {
    // 0xABCD = 2 bytes, but we request 12 bits → loop runs twice → 2 bytes
    const i = 0xABCD;
    const n = 12;
    assert.strictEqual(ctx.pool, 0, 'initial pool index should be 0');
    ctx.collectInt(i, n);
    // 2 bytes added → pool index should be 2
    assert.strictEqual(ctx.pool, 2, 'pool index should advance by 2 for 12 bits');
  });

  it('should wrap the pool index after reaching the last pool (31 → 0)', function () {
    // Manually set the pool index near the end
    ctx.pool = 30;
    // Add 4 bytes → 30 → 31 → 0 → 1
    ctx.collectInt(0xFFFFFFFF, 32);
    assert.strictEqual(ctx.pool, 2, 'pool index should wrap around after 31');
  });

  it('test_collectInt_exceptions: should throw appropriate errors for invalid inputs', function () {
    const exceptionCases = [
      {
        // Symbol cannot be converted to a number for the bitwise shift.
        i: Symbol('test'),
        n: 16,
        expectedError: TypeError,
        messageFragment: 'cannot convert a Symbol value to a number',
        description: 'Passing a Symbol as the integer entropy should cause a TypeError.'
      },
      {
        // BigInt is not allowed with bitwise operators.
        i: 10n,
        n: 24,
        expectedError: TypeError,
        messageFragment: 'bigint cannot be mixed with other types',
        description: 'Providing a BigInt should trigger a TypeError.'
      },
      {
        // Object whose primitive conversion throws should propagate that error.
        i: {
          toString() {
            throw new Error('conversion failed');
          }
        },
        n: 8,
        expectedError: Error,
        messageFragment: 'conversion failed',
        description: 'An object whose conversion throws should propagate the error.'
      }
    ];

    exceptionCases.forEach(({ i, n, expectedError, messageFragment, description }) => {
      assert.throws(
        () => ctx.collectInt(i, n),
        err => err instanceof expectedError && err.message.includes(messageFragment),
        description
      );
    });
  });
});
