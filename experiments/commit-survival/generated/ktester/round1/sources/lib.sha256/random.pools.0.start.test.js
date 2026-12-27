const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that creates a new SHA‑256 message‑digest instance.
 * node‑forge exposes this via `forge.sha256.create()`.
 */
function newDigest() {
  return node_forge.sha256.create();
}

describe('random.pools.0.start', function () {
  let pool;

  // Runs once before all tests in this block
  before(function () {
    // Retrieve the pool instance that contains the start method.
    // The pool is stored under the key "0" in node_forge.random.pools.
    pool = node_forge.random.pools['0'];
    // Ensure the pool object exists and has a start function.
    assert.ok(pool, 'random pool "0" should exist');
    assert.strictEqual(typeof pool.start, 'function', 'pool.start should be a function');
  });

  // Runs before each test
  beforeEach(function () {
    // No per‑test setup required for this simple suite.
  });

  // Runs after each test
  afterEach(function () {
    // No per‑test teardown required.
  });

  // Runs once after all tests in this block
  after(function () {
    // Clean up the reference to the pool.
    pool = null;
  });

  it('should return a SHA‑256 digest object with proper initial state', function () {
    // Invoke the focal method.
    const md = pool.start();

    // Verify that the returned object looks like a SHA‑256 message digest.
    assert.ok(md, 'start() should return a digest object');
    assert.strictEqual(md.algorithm, 'sha256', 'algorithm should be sha256');
    assert.strictEqual(md.blockLength, 64, 'blockLength should be 64 bytes');
    assert.strictEqual(md.digestLength, 32, 'digestLength should be 32 bytes');

    // Verify that the internal message length counters are reset.
    assert.strictEqual(md.messageLength, 0, 'messageLength should be reset to 0');
    // fullMessageLength is an array of 2 uint32 values (8 bytes total).
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert.strictEqual(md.fullMessageLength.length, 2, 'fullMessageLength should have 2 entries');
    assert.deepStrictEqual(md.fullMessageLength, [0, 0], 'fullMessageLength values should be zeroed');

    // Verify that the initial hash state matches the SHA‑256 constants.
    // These are not exposed directly, but we can infer them by calling
    // digest() on an empty message and comparing the result to the known
    // SHA‑256 of an empty string.
    const emptyDigest = md.digest();
    const expectedHex =
      'e3b0c44298fc1c149afbf4c8996fb924' +
      '27ae41e4649b934ca495991b7852b855';
    const actualHex = emptyDigest.toHex();
    assert.strictEqual(actualHex, expectedHex, 'digest of empty input should match SHA‑256 spec');
  });

  it('should reset state when called multiple times', function () {
    // First digest: feed some data, then reset.
    const md1 = pool.start();
    md1.update('test data');
    const beforeReset = md1.digest().toHex();

    // Call start again to reset.
    const md2 = pool.start();
    // After reset, digest of empty message must equal the known empty hash.
    const afterReset = md2.digest().toHex();

    const expectedEmptyHex =
      'e3b0c44298fc1c149afbf4c8996fb924' +
      '27ae41e4649b934ca495991b7852b855';
    assert.strictEqual(afterReset, expectedEmptyHex, 'state should be reset to initial values');
    // Ensure that the two digests are different (since md1 had data).
    assert.notStrictEqual(beforeReset, afterReset, 'digest after feeding data should differ from reset digest');
  });

  it('sha256.start (initialization on create)', function () {
    const md = newDigest(); // start() is called automatically in create()
    // Public static fields must be present and correct.
    assert.strictEqual(md.algorithm, 'sha256');
    assert.strictEqual(md.blockLength, 64);
    assert.strictEqual(md.digestLength, 32);
    // Counters must be zero.
    assert.strictEqual(md.messageLength, 0);
    assert.deepStrictEqual(md.fullMessageLength, [0, 0]);
    // The digest of an empty message must match the SHA‑256 spec.
    const emptyHex = md.digest().toHex();
    const expectedEmpty =
      'e3b0c44298fc1c149afbf4c8996fb924' +
      '27ae41e4649b934ca495991b7852b855';
    assert.strictEqual(emptyHex, expectedEmpty);
  });

  it('sha256.start (reset after update)', function () {
    const md = newDigest();
    md.update('The quick brown fox jumps over the lazy dog');
    const beforeReset = md.digest().toHex();

    // Reset the same instance.
    const returned = md.start();
    assert.strictEqual(returned, md, 'start() must return the same object');

    // After reset, the digest of an empty message must be the empty‑hash.
    const afterReset = md.digest().toHex();
    const expectedEmpty =
      'e3b0c44298fc1c149afbf4c8996fb924' +
      '27ae41e4649b934ca495991b7852b855';
    assert.strictEqual(afterReset, expectedEmpty);
    // Ensure the two digests differ (the first one is not the empty hash).
    assert.notStrictEqual(beforeReset, afterReset);
  });

  it('sha256.start (return value)', function () {
    const md = newDigest();
    const ret = md.start();
    assert.strictEqual(ret, md, 'start() should return the digest object itself');
  });

  it('sha256.start (multiple consecutive calls)', function () {
    const md = newDigest();
    // Call start several times without any updates.
    md.start();
    md.start();
    md.start();

    // Verify that the public counters are still zero / default.
    assert.strictEqual(md.messageLength, 0);
    assert.deepStrictEqual(md.fullMessageLength, [0, 0]);
    // The empty digest must still be correct.
    const emptyHex = md.digest().toHex();
    const expectedEmpty =
      'e3b0c44298fc1c149afbf4c8996fb924' +
      '27ae41e4649b934ca495991b7852b855';
    assert.strictEqual(emptyHex, expectedEmpty);
  });

  it('sha256.start (reset after digest)', function () {
    const md = newDigest();
    md.update('some non‑empty data');
    const firstDigest = md.digest().toHex();

    // After digest, the internal buffer is cleared but the state is *not*
    // automatically reset. Calling start must bring us back to the pristine
    // state.
    md.start();
    const emptyHex = md.digest().toHex();
    const expectedEmpty =
      'e3b0c44298fc1c149afbf4c8996fb924' +
      '27ae41e4649b934ca495991b7852b855';
    assert.strictEqual(emptyHex, expectedEmpty);
    // The first digest must differ from the empty‑hash.
    assert.notStrictEqual(firstDigest, emptyHex);
  });

  it('sha256.start (reset after utf8 update)', function () {
    const md = newDigest();
    md.update('é', 'utf8'); // multi‑byte character
    const afterUtf8 = md.digest().toHex();

    // Reset and verify empty hash again.
    md.start();
    const emptyHex = md.digest().toHex();
    const expectedEmpty =
      'e3b0c44298fc1c149afbf4c8996fb924' +
      '27ae41e4649b934ca495991b7852b855';
    assert.strictEqual(emptyHex, expectedEmpty);
    // The digest after the UTF‑8 update must not be the empty hash.
    assert.notStrictEqual(afterUtf8, emptyHex);
  });

  it('sha256.start (preserves static properties)', function () {
    const md = newDigest();
    // Capture the static fields.
    const staticProps = {
      algorithm: md.algorithm,
      blockLength: md.blockLength,
      digestLength: md.digestLength,
      messageLengthSize: md.messageLengthSize
    };
    // Perform a reset.
    md.start();
    // Verify they are unchanged.
    assert.strictEqual(md.algorithm, staticProps.algorithm);
    assert.strictEqual(md.blockLength, staticProps.blockLength);
    assert.strictEqual(md.digestLength, staticProps.digestLength);
    assert.strictEqual(md.messageLengthSize, staticProps.messageLengthSize);
  });

  it('sha256.start (fullMessageLength array size)', function () {
    const md = newDigest();
    const expectedLength = md.messageLengthSize / 4; // default 8 / 4 = 2
    assert.strictEqual(
      md.fullMessageLength.length,
      expectedLength,
      `fullMessageLength should contain ${expectedLength} entries`
    );
  });

  it('sha256.start (idempotent after multiple updates)', function () {
    const md = newDigest();
    // Perform several updates with arbitrary data.
    md.update('first chunk');
    md.update('second chunk');
    md.update('third chunk');
    // Now call start three times in a row.
    md.start();
    md.start();
    md.start();

    // Verify counters are zero again.
    assert.strictEqual(md.messageLength, 0);
    assert.deepStrictEqual(md.fullMessageLength, [0, 0]);

    // Empty digest must be the known constant.
    const emptyHex = md.digest().toHex();
    const expectedEmpty =
      'e3b0c44298fc1c149afbf4c8996fb924' +
      '27ae41e4649b934ca495991b7852b855';
    assert.strictEqual(emptyHex, expectedEmpty);
  });
});
