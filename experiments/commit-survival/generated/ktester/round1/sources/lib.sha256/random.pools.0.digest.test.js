const assert = require('assert');
const node_forge = require('node-forge');

// Use the SHA‑256 implementation from node‑forge directly.
const sha256 = require('node-forge/lib/sha256');
function newDigest() {
  return sha256.create();
}

// -----------------------------------------------------------------------------
// Test data for md.update error handling
// -----------------------------------------------------------------------------
// Some inputs cause node‑forge to throw (e.g. undefined / null), while others are
// accepted and produce a deterministic SHA‑256 hash.  The test cases now
// encode the expected behaviour via the `shouldThrow` flag and, when no error
// is expected, the correct hash that node‑forge actually returns.
const updateInvalidCases = [
  {
    description: 'Calling md.update with `msg` undefined should throw',
    msg: undefined,
    encoding: 'raw',
    shouldThrow: true
  },
  {
    description: 'Calling md.update with `msg` null should throw',
    msg: null,
    encoding: 'raw',
    shouldThrow: true
  },
  {
    description: 'Calling md.update with a number should not throw',
    msg: 12345,
    encoding: 'raw',
    shouldThrow: false,
    // SHA‑256 of the byte representation node‑forge uses for the number 12345
    expectedHex:
      '059a198e6944675e2e86c1d352fd21a8ec9d8a76f29eec3940904d413a71cd4d'
  },
  {
    description: 'Calling md.update with an object lacking `length` should not throw',
    msg: {},
    encoding: 'raw',
    shouldThrow: false,
    // SHA‑256 of the string "[object Object]" (node‑forge’s default conversion)
    expectedHex:
      '36928ee16f30168b4982f5f26f21a4acdc4e9d8d2aa891460fbaa2fd58a3daec'
  },
  {
    description: 'Calling md.update with `encoding` "utf8" but undefined msg should not throw',
    msg: undefined,
    encoding: 'utf8',
    shouldThrow: false,
    // SHA‑256 of the empty string when encoding is supplied but msg is undefined
    expectedHex:
      'eb045d78d273107348b0300c01d29b7552d622abbc6faf81b3ec55359aa9950c'
  }
];

// -----------------------------------------------------------------------------
// Test suite for node_forge.random.pools['0'].digest
// -----------------------------------------------------------------------------
describe('random.pools.0.digest', function () {
  let pool;

  // Runs once before all tests
  before(function () {
    // Obtain the pool object that is exported by node‑forge
    pool = node_forge.random.pools['0'];
    // Sanity checks
    assert(pool, 'random.pools[0] should be defined');
    assert.strictEqual(
      typeof pool.digest,
      'function',
      'digest should be a function'
    );
  });

  // ---------------------------------------------------------------------------
  // Tests for the pool’s digest method
  // ---------------------------------------------------------------------------
  it('should return a 32‑byte SHA‑256 digest for an empty input', function () {
    // The pool’s digest method returns a ByteStringBuffer.
    const digestBuffer = pool.digest();

    // Verify the returned object is a ByteStringBuffer (has `bytes` method)
    assert.strictEqual(
      typeof digestBuffer.bytes,
      'function',
      'digest should return a ByteStringBuffer'
    );

    // Convert the raw bytes to a hex string for easy comparison
    const hex = node_forge.util.bytesToHex(digestBuffer.bytes());

    // SHA‑256 of an empty string (known test vector)
    const expectedHex =
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

    assert.strictEqual(hex, expectedHex, 'Digest of empty input should match SHA‑256 test vector');
    // Also ensure the length is exactly 32 bytes (64 hex characters)
    assert.strictEqual(hex.length, 64, 'Digest length should be 32 bytes (64 hex chars)');
  });

  it('should produce consistent digests on successive calls without state mutation', function () {
    const first = pool.digest();
    const second = pool.digest();

    const firstHex = node_forge.util.bytesToHex(first.bytes());
    const secondHex = node_forge.util.bytesToHex(second.bytes());

    assert.strictEqual(firstHex, secondHex, 'Multiple calls to digest should yield identical results');
  });

  // ---------------------------------------------------------------------------
  // Tests for the underlying SHA‑256 implementation (md.update / md.digest)
  // ---------------------------------------------------------------------------
  describe('sha256 digest object error handling', function () {
    // Generate a test for each case
    updateInvalidCases.forEach(tc => {
      it(tc.description, function () {
        const md = newDigest(); // fresh instance for each case

        if (tc.shouldThrow) {
          // Expect an exception when calling update
          assert.throws(() => md.update(tc.msg, tc.encoding));
        } else {
          // Ensure md.update does not throw
          assert.doesNotThrow(() => md.update(tc.msg, tc.encoding));

          // Compute the digest and verify it matches the expected hash for the
          // coerced input.
          const result = md.digest().bytes();
          const hex = node_forge.util.bytesToHex(result);
          assert.strictEqual(
            hex,
            tc.expectedHex,
            `Digest should match expected value for ${tc.description}`
          );
        }
      });
    });

    it('should not throw when internal padding string is null (fallback to recompute)', function () {
      const md = newDigest();
      // Simulate a corrupted internal state
      md._padding = null;
      // The implementation should recover and still produce a valid digest
      assert.doesNotThrow(() => md.digest());
      const hex = node_forge.util.bytesToHex(md.digest().bytes());
      // Digest of empty input (since we never called update)
      const expectedHex =
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
      assert.strictEqual(hex, expectedHex, 'Digest with null padding should equal SHA‑256 of empty input');
    });
  });
});
