const assert = require('assert');
const node_forge = require('node-forge');

describe('random.pools.0.digest', function () {
  // The pool object we will be testing
  let pool;

  before(function () {
    // Ensure the random module is loaded and the pool exists
    assert.ok(node_forge.random, 'node_forge.random should be defined');
    assert.ok(node_forge.random.pools, 'node_forge.random.pools should be defined');
    assert.ok(node_forge.random.pools['0'], 'node_forge.random.pools["0"] should be defined');
    pool = node_forge.random.pools['0'];
  });

  beforeEach(function () {
    // No per‑test setup required for this pool; we just keep a reference
    // to the pool object that was verified in `before`.
    assert.ok(pool, 'pool should be available before each test');
  });

  it('should return a 32‑byte buffer when digest is called', function () {
    const digest = pool.digest(); // invoke the focal function
    // The digest should be a forge ByteBuffer
    assert.ok(digest && typeof digest === 'object', 'digest should be an object');
    // ByteBuffer has a `length()` method returning the number of bytes
    assert.strictEqual(digest.length(), 32, 'SHA‑256 digest length must be 32 bytes');
  });

  it('should produce deterministic output for successive calls', function () {
    const first = pool.digest();
    const second = pool.digest();
    // Convert buffers to hex strings for easy comparison
    const firstHex = first.toHex();
    const secondHex = second.toHex();
    assert.strictEqual(firstHex, secondHex, 'Digest should be deterministic across calls');
    // Verify the hex string length (64 hex chars = 32 bytes)
    assert.strictEqual(firstHex.length, 64, 'Hex representation should be 64 characters');
  });

  it('should match the known SHA‑256 hash of an empty input when the pool is fresh', function () {
    // The pool starts with an empty internal buffer; its digest should equal
    // SHA‑256 of an empty string.
    const emptyHashHex = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    const digest = pool.digest();
    assert.strictEqual(digest.toHex(), emptyHashHex, 'Digest of empty pool must match SHA‑256 of empty string');
  });
});
