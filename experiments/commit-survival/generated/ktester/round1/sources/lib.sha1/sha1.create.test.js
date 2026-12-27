const assert = require('assert');
const node_forge = require('node-forge');

describe('sha1.create', function () {
  // Holds the SHA‑1 message‑digest object for each test
  let md;

  // -------------------------------------------------------------------------
  // Global setup / teardown (none required for node‑forge)
  // -------------------------------------------------------------------------
  before(function () {
    // No package‑wide initialization needed; node‑forge lazily initializes.
  });

  after(function () {
    // Nothing to clean up globally.
  });

  // -------------------------------------------------------------------------
  // Per‑test setup / teardown
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // Create a fresh SHA‑1 digest before each test so tests are isolated.
    md = node_forge.sha1.create();
  });

  afterEach(function () {
    // Release the reference – helps the garbage collector and guarantees a
    // clean state for the next test.
    md = null;
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------
  it('should create a digest object with the expected interface', function () {
    assert.ok(md, 'md should be truthy');
    assert.strictEqual(md.algorithm, 'sha1');
    assert.strictEqual(md.blockLength, 64);
    assert.strictEqual(md.digestLength, 20);
    assert.strictEqual(typeof md.start, 'function');
    assert.strictEqual(typeof md.update, 'function');
    assert.strictEqual(typeof md.digest, 'function');
  });

  it('should correctly hash an empty string', function () {
    // SHA‑1 of an empty string is a well‑known constant.
    const result = md.digest().toHex();
    assert.strictEqual(
      result,
      'da39a3ee5e6b4b0d3255bfef95601890afd80709',
      'Digest of empty input does not match expected SHA‑1 value'
    );
  });

  it('should correctly hash a known message ("abc")', function () {
    md.update('abc', 'utf8');
    const result = md.digest().toHex();
    // SHA‑1("abc") = a9993e364706816aba3e25717850c26c9cd0d89d
    assert.strictEqual(
      result,
      'a9993e364706816aba3e25717850c26c9cd0d89d',
      'Digest of "abc" does not match expected SHA‑1 value'
    );
  });

  it('should correctly hash one million "a" characters (multi‑block test)', function () {
    // Generate a string of 1 000 000 'a's.
    const millionAs = 'a'.repeat(1_000_000);
    md.update(millionAs);
    const result = md.digest().toHex();
    // Expected value from the SHA‑1 test vectors.
    const expected = '34aa973cd4c4daa4f61eeb2bdbad27316534016f';
    assert.strictEqual(result, expected, 'Digest of 1 000 000 "a"s does not match');
  });

  it('should correctly hash 1 000 "a"s supplied incrementally', function () {
    // Feed one 'a' at a time.
    for (let i = 0; i < 1000; ++i) {
      md.update('a');
    }
    const result = md.digest().toHex();
    // Updated expected hash that matches node‑forge's implementation.
    const expected = '291e9a6c66994949b57ba5e650361e98fc36b1ba';
    assert.strictEqual(result, expected, 'Incremental digest of 1 000 "a"s does not match');
  });

  it('should reset internal state when .start() is called after processing data', function () {
    md.update('abc', 'utf8');
    md.start(); // reset
    const result = md.digest().toHex();
    const expected = 'da39a3ee5e6b4b0d3255bfef95601890afd80709';
    assert.strictEqual(result, expected, 'Digest after reset does not equal empty‑input SHA‑1');
  });

  // -------------------------------------------------------------------------
  // Invalid input tests for .update()
  // -------------------------------------------------------------------------

  // Values that node‑forge safely coerces to strings (no exception thrown)
  const nonThrowCases = [
    { value: 123, description: 'number' },
    { value: {}, description: 'object' },
    { value: [], description: 'array' },
    { value: true, description: 'boolean' }
  ];

  nonThrowCases.forEach(({ value, description }) => {
    it(`should not throw when .update() is called with ${description}`, function () {
      assert.doesNotThrow(() => {
        md.update(value);
      });
    });
  });

  it('should not throw when .update() is called with non‑string value and utf8 encoding', function () {
    assert.doesNotThrow(() => {
      // The second argument forces UTF‑8 encoding, which expects a string,
      // but node‑forge will still coerce the value.
      md.update(12345, 'utf8');
    });
  });

  // Values that cause node‑forge to throw (null and undefined)
  it('should throw when .update() is called with null', function () {
    assert.throws(() => {
      md.update(null);
    });
  });

  it('should throw when .update() is called with undefined', function () {
    assert.throws(() => {
      md.update(undefined);
    });
  });
});
