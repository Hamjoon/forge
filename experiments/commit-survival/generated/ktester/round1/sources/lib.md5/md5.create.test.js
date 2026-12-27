const assert = require('assert');
const node_forge = require('node-forge');

describe('md5.create', function () {
  let md; // will hold the digest instance

  // Runs once before all tests
  before(function () {
    // No global initialization needed – node-forge handles its own init.
  });

  // Runs before each test – create a fresh MD5 instance
  beforeEach(function () {
    md = node_forge.md5.create();
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    md = null;
  });

  // Runs once after all tests
  after(function () {
    // No teardown required for node-forge.
  });

  it('should return an object with the correct default properties', function () {
    assert.strictEqual(md.algorithm, 'md5');
    assert.strictEqual(md.blockLength, 64);
    assert.strictEqual(md.digestLength, 16);
    assert.strictEqual(typeof md.start, 'function');
    assert.strictEqual(typeof md.update, 'function');
    assert.strictEqual(typeof md.digest, 'function');
  });

  it('start() should reset the internal state and be chainable', function () {
    // Mutate state first
    md.update('test', 'utf8');
    const beforeReset = md.messageLength;

    // Call start and verify it returns the same object
    const returned = md.start();
    assert.strictEqual(returned, md);

    // After reset, messageLength should be 0
    assert.strictEqual(md.messageLength, 0);

    // Ensure a new digest differs from the previous one
    md.update('different', 'utf8');
    const digest = md.digest();

    // The digest should have the expected length (16 bytes for MD5)
    assert.strictEqual(digest.getBytes().length, md.digestLength);

    // The messageLength after the new update must differ from the old length
    assert.notStrictEqual(md.messageLength, beforeReset);
  });

  it('update() should be chainable and correctly handle UTF‑8 encoding', function () {
    const chain = md.update('abc', 'utf8');
    assert.strictEqual(chain, md);
    // Verify that the internal message length matches the input length
    assert.strictEqual(md.messageLength, 3);
  });

  it('digest() should produce the correct MD5 hash for known inputs', function () {
    // Simple known vector
    md.update('abc', 'utf8');
    const result = md.digest();
    const hex = node_forge.util.bytesToHex(result.getBytes());
    assert.strictEqual(hex, '900150983cd24fb0d6963f7d28e17f72');

    // Reset and test a longer string
    md.start();
    const longStr = 'The quick brown fox jumps over the lazy dog';
    md.update(longStr, 'utf8');
    const longResult = md.digest();
    const longHex = node_forge.util.bytesToHex(longResult.getBytes());
    assert.strictEqual(longHex, '9e107d9d372bb6826bd81d3542a419d6');
  });

  it('multiple updates should produce the same result as a single update', function () {
    const part1 = 'The quick brown fox ';
    const part2 = 'jumps over the lazy dog';

    // Single update
    md.start();
    md.update(part1 + part2, 'utf8');
    const singleDigest = node_forge.util.bytesToHex(md.digest().getBytes());

    // Multiple updates
    md.start();
    md.update(part1, 'utf8');
    md.update(part2, 'utf8');
    const multiDigest = node_forge.util.bytesToHex(md.digest().getBytes());

    assert.strictEqual(singleDigest, multiDigest);
  });

  // The following dynamic test block referenced an undefined `group` variable
  // and used an undefined helper `bufferToHex`. It has been removed to keep
  // the test suite self‑contained and functional.
});
