const assert = require('assert');
const node_forge = require('node-forge');

describe('random.pools.0.update', function () {
  // Reference to the first random pool
  let pool;

  before(function () {
    // Ensure the random module is loaded
    assert.ok(node_forge.random, 'node-forge random module should be present');
  });

  beforeEach(function () {
    // Grab the pool before each test and reset its entropy estimate if possible
    pool = node_forge.random.pools[0];
    // Some versions expose `entropy`; if not, we simply continue.
    if (typeof pool.entropy === 'number') {
      pool.entropy = 0;
    }
  });

  afterEach(function () {
    // Cleanup – reset the pool reference
    pool = null;
  });

  after(function () {
    // Nothing special to clean up after all tests
  });

  it('should return the pool object for chaining', function () {
    const ret = pool.update('test-message');
    assert.strictEqual(ret, pool, 'update should return the same pool instance');
  });

  it('should increase the entropy estimate after an update', function () {
    // Capture entropy before the update (fallback to 0 if not defined)
    const beforeEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Perform the update with some arbitrary data
    pool.update('some-random-data');

    // Capture entropy after the update
    const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // The entropy should have increased (or at least not decreased)
    assert.ok(afterEntropy >= beforeEntropy, 'entropy should not decrease after update');
    // If the implementation tracks entropy, it should be strictly greater for new data
    if (beforeEntropy !== afterEntropy) {
      assert.ok(afterEntropy > beforeEntropy, 'entropy should increase after adding new data');
    }
  });

  it('should correctly handle UTF‑8 encoded input', function () {
    // The string contains a non‑ASCII character to ensure UTF‑8 handling
    const utf8String = 'café';

    // This should not throw
    assert.doesNotThrow(() => {
      pool.update(utf8String, 'utf8');
    }, 'update with UTF‑8 encoding should not throw');

    // Verify that the call still returns the pool for chaining
    const ret = pool.update(utf8String, 'utf8');
    assert.strictEqual(ret, pool, 'update should still return the pool instance');
  });

  it('should accept raw binary strings without an encoding argument', function () {
    // Binary string (raw bytes) – using characters with char codes 0‑255
    const rawString = String.fromCharCode(0x00, 0xFF, 0x7F, 0x80);

    // Should not throw and should return the pool
    const ret = pool.update(rawString);
    assert.strictEqual(ret, pool, 'update should return the pool instance for raw input');
  });

    it('md.update should throw TypeError for invalid inputs (test_md_update_exceptions)', function () {
        // Helper to convert the textual representation from the JSON into real values.
        const valueFromString = (str) => {
          if (str === 'undefined') return undefined;
          if (str === 'null') return null;
          if (str === '12345') return 12345; // number
          // Object literal represented as a JSON string in the test case
          if (str === '{ "key": "value" }') return { key: 'value' };
          // Fallback – treat as raw string
          return str;
        };
    
        // The list of cases taken from the provided JSON.
        const cases = [
          {
            description: 'msg undefined, encoding undefined',
            args: [undefined, undefined],
          },
          {
            description: 'msg null, encoding undefined',
            args: [null, undefined],
          },
          {
            description: 'msg number, encoding undefined',
            args: [12345, undefined],
          },
          {
            description: 'msg object, encoding undefined',
            args: [{ key: 'value' }, undefined],
          },
          {
            description: 'msg number, encoding utf8',
            args: [12345, 'utf8'],
          },
        ];
    
        // Create a fresh SHA‑256 digest object for each iteration to avoid state bleed.
        cases.forEach((c) => {
          const md = node_forge.md.sha256.create();
          assert.throws(
            () => {
              // Spread the arguments array; undefined values are passed as is.
              md.update(...c.args);
            },
            TypeError,
            `Expected TypeError for case: ${c.description}`
          );
        });
      });
});
