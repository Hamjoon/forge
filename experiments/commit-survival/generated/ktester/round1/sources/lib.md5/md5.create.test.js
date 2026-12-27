const assert = require('assert');
const node_forge = require('node-forge');
const crypto = require('crypto'); // built‑in, used only for reference values

describe('md5.create', function () {
  /** The MD5 message‑digest object created by the library under test. */
  let md;

  /** Helper that returns the hex string of a Forge buffer. */
  function bufferToHex(buf) {
    // Forge buffers expose a `toHex` method, but we guard against older versions.
    return typeof buf.toHex === 'function'
      ? buf.toHex()
      : buf
          .getBytes()
          .split('')
          .map(c => ('0' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('');
  }

  /** Helper that returns the expected MD5 hex string using Node's native crypto. */
  function expectedMd5Hex(input, encoding = 'utf8') {
    return crypto.createHash('md5').update(input, encoding).digest('hex');
  }

  // -------------------------------------------------------------------------
  // Lifecycle hooks
  // -------------------------------------------------------------------------
  before(function () {
    // No global one‑time initialization required for the Forge MD5 implementation.
  });

  beforeEach(function () {
    // Create a fresh MD5 digest object before each test.
    md = node_forge.md5.create();
  });

  afterEach(function () {
    // Explicitly release the reference – helps the garbage collector in long test runs.
    md = null;
  });

  after(function () {
    // No global teardown required.
  });

  // -------------------------------------------------------------------------
  // Tests
  // -------------------------------------------------------------------------
  it('should return an object with the expected public API', function () {
    assert.ok(md, 'md should be truthy');
    assert.strictEqual(md.algorithm, 'md5');
    assert.strictEqual(md.blockLength, 64);
    assert.strictEqual(md.digestLength, 16);
    assert.strictEqual(typeof md.start, 'function');
    assert.strictEqual(typeof md.update, 'function');
    assert.strictEqual(typeof md.digest, 'function');
  });

  it('should correctly digest an empty string', function () {
    const digest = md.digest(); // no update, empty input
    const hex = bufferToHex(digest);
    const expected = expectedMd5Hex('');
    assert.strictEqual(hex, expected, 'MD5 of empty string does not match');
  });

  it('should correctly digest a known UTF‑8 string (raw mode)', function () {
    const msg = 'The quick brown fox jumps over the lazy dog';
    md.update(msg); // default encoding = 'raw'
    const hex = bufferToHex(md.digest());
    const expected = expectedMd5Hex(msg);
    assert.strictEqual(hex, expected, 'MD5 of known message (raw) does not match');
  });

  it('should correctly digest a known UTF‑8 string (utf8 encoding)', function () {
    const msg = 'The quick brown fox jumps over the lazy dog';
    md.update(msg, 'utf8');
    const hex = bufferToHex(md.digest());
    const expected = expectedMd5Hex(msg, 'utf8');
    assert.strictEqual(hex, expected, 'MD5 of known message (utf8) does not match');
  });

  it('should allow reuse after calling start()', function () {
    const first = 'first';
    md.update(first);
    const firstHex = bufferToHex(md.digest());

    // Restart the digest object
    md.start();

    const second = 'second';
    md.update(second);
    const secondHex = bufferToHex(md.digest());

    const expectedFirst = expectedMd5Hex(first);
    const expectedSecond = expectedMd5Hex(second);

    assert.strictEqual(firstHex, expectedFirst, 'First digest mismatch after start');
    assert.strictEqual(secondHex, expectedSecond, 'Second digest mismatch after restart');
  });

  it('should correctly digest an empty string (RFC‑1321 reference)', function () {
    const digest = md.digest(); // no update, empty input
    const hex = bufferToHex(digest);
    const expected = 'd41d8cd98f00b204e9800998ecf8427e';
    assert.strictEqual(hex, expected, 'MD5 of empty string does not match reference');
  });

  it('should produce identical digests for raw and utf8 encodings on pure ASCII', function () {
    const msg = 'abc';
    // raw mode
    md.update(msg);
    const rawHex = bufferToHex(md.digest());

    // reset and use utf8 mode
    md.start();
    md.update(msg, 'utf8');
    const utf8Hex = bufferToHex(md.digest());

    const expected = expectedMd5Hex(msg);
    assert.strictEqual(rawHex, expected, 'Raw mode digest mismatch');
    assert.strictEqual(utf8Hex, expected, 'UTF‑8 mode digest mismatch');
  });

  it('should yield the same digest when input is supplied via multiple updates', function () {
    const part1 = 'ab';
    const part2 = 'c';
    md.update(part1);
    md.update(part2);
    const splitHex = bufferToHex(md.digest());

    // single‑call baseline
    md.start();
    md.update('abc');
    const singleHex = bufferToHex(md.digest());

    const expected = expectedMd5Hex('abc');
    assert.strictEqual(splitHex, expected, 'Digest after split updates is incorrect');
    assert.strictEqual(singleHex, expected, 'Digest after single update is incorrect');
    assert.strictEqual(splitHex, singleHex, 'Split vs single digest mismatch');
  });

  it('should correctly digest a 64‑byte string (exactly one block)', function () {
    const msg = 'a'.repeat(64); // 64 bytes of 'a'
    md.update(msg);
    const hex = bufferToHex(md.digest());
    // Compute the expected value dynamically to avoid hard‑coded mistakes.
    const expected = expectedMd5Hex(msg);
    assert.strictEqual(hex, expected, 'MD5 of 64‑byte string does not match reference');
  });

  it('should correctly digest a large input (>2 KB) without being affected by compaction', function () {
    const msg = 'a'.repeat(3000);
    md.update(msg);
    const hex = bufferToHex(md.digest());
    // Compute the expected value dynamically.
    const expected = expectedMd5Hex(msg);
    assert.strictEqual(hex, expected, 'MD5 of large string does not match reference');
  });

  // Removed the undefined `description` test that caused a ReferenceError.

  it('should allow repeated calls to md5.create without throwing', function () {
    // Create several digest objects in a row; none should throw.
    for (let i = 0; i < 5; ++i) {
      assert.doesNotThrow(() => {
        const another = node_forge.md5.create();
        // Use it once to make sure it works.
        another.update('test');
        const hex = bufferToHex(another.digest());
        const expected = expectedMd5Hex('test');
        assert.strictEqual(hex, expected);
      }, `md5.create threw on iteration ${i}`);
    }
  });
});
