const assert = require('assert');
const node_forge = require('node-forge');
const crypto = require('crypto');

describe('md.sha512/256.create', function () {
  let md; // will hold the message‑digest object for each test

  // Runs once before all tests in this block.
  before(function () {
    // No global initialization required; node-forge lazily initializes.
  });

  // Runs before each test.
  beforeEach(function () {
    // Create a fresh SHA‑512/256 digest object.
    // The exported accessor is node_forge.md['sha512/256'].create().
    md = node_forge.md['sha512/256'].create();
  });

  // Runs after each test.
  afterEach(function () {
    // Explicit cleanup is not needed; just drop the reference.
    md = null;
  });

  // Runs once after all tests in this block.
  after(function () {
    // Nothing to clean up globally.
  });

  it('should expose the correct digest properties', function () {
    // The object is automatically started by the create() call.
    assert.strictEqual(md.algorithm, 'sha512/256');
    assert.strictEqual(md.blockLength, 128);
    // SHA‑512/256 produces a 256‑bit (32‑byte) digest.
    assert.strictEqual(md.digestLength, 32);
  });

  it('should compute the same hash as Node\'s crypto module', function () {
    const message = 'abc';
    // Update the forge digest (utf8 encoding is required for string input).
    md.update(message, 'utf8');
    const forgeDigestHex = md.digest().toHex();

    // Compute the expected value with the built‑in crypto module.
    const cryptoDigestHex = crypto
      .createHash('sha512-256')
      .update(message, 'utf8')
      .digest('hex');

    assert.strictEqual(forgeDigestHex, cryptoDigestHex);
  });

  it('should allow multiple updates before final digest', function () {
    const part1 = 'ab';
    const part2 = 'c';
    md.update(part1, 'utf8');
    md.update(part2, 'utf8');
    const forgeDigestHex = md.digest().toHex();

    const cryptoDigestHex = crypto
      .createHash('sha512-256')
      .update('abc', 'utf8')
      .digest('hex');

    assert.strictEqual(forgeDigestHex, cryptoDigestHex);
  });
});
