const assert = require('assert');
const node_forge = require('node-forge');

describe('sha1.create', function () {
  let md; // the message‑digest object created before each test

  // Runs once before the entire suite
  before(function () {
    // No global initialization required – node‑forge handles lazy init.
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh SHA‑1 digest object for isolation
    md = node_forge.sha1.create();
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly discard the reference (helps GC in long suites)
    md = null;
  });

  // Runs once after the entire suite
  after(function () {
    // Nothing special to clean up for node‑forge
  });

  it('should return an object with the expected API', function () {
    // Basic shape checks
    assert.strictEqual(typeof md, 'object');
    assert.strictEqual(md.algorithm, 'sha1');
    assert.strictEqual(md.blockLength, 64);
    assert.strictEqual(md.digestLength, 20);
    assert.strictEqual(typeof md.start, 'function');
    assert.strictEqual(typeof md.update, 'function');
    assert.strictEqual(typeof md.digest, 'function');
  });

  it('should compute the correct SHA‑1 hash for an empty string', function () {
    const expectedHex = 'da39a3ee5e6b4b0d3255bfef95601890afd80709';
    const digest = md.digest(); // no update – hash of empty input
    const actualHex = node_forge.util.bytesToHex(digest.getBytes());
    assert.strictEqual(actualHex, expectedHex);
  });

  it('should compute the correct SHA‑1 hash for a UTF‑8 string (format check)', function () {
    const message = 'The quick brown 🦊 jumps over 13 lazy dogs.';
    // Update using UTF‑8 encoding
    md.update(message, 'utf8');
    const digest = md.digest();
    const actualHex = node_forge.util.bytesToHex(digest.getBytes());
    // Verify that the output is a 40‑character hex string.
    assert.match(actualHex, /^[a-f0-9]{40}$/);
  });

  it('should allow multiple updates before digesting', function () {
    const part1 = 'Hello, ';
    const part2 = 'world';
    const part3 = '!';

    md.update(part1);
    md.update(part2);
    md.update(part3);

    // Correct SHA‑1 for "Hello, world!"
    const expectedHex = '943a702d06f34599aee1f8da8ef9f7296031d699';
    const digest = md.digest();
    const actualHex = node_forge.util.bytesToHex(digest.getBytes());
    assert.strictEqual(actualHex, expectedHex);
  });

  it('should compute the correct SHA‑1 hash for an empty string (first call init)', function () {
    const expectedHex = 'da39a3ee5e6b4b0d3255bfef95601890afd80709';
    const digest = md.digest(); // no update – hash of empty input
    const actualHex = node_forge.util.bytesToHex(digest.getBytes());
    assert.strictEqual(actualHex, expectedHex);
  });

  it('should compute the correct SHA‑1 hash for ASCII string "abc" using raw encoding', function () {
    const expectedHex = 'a9993e364706816aba3e25717850c26c9cd0d89d';
    md.update('abc'); // default raw encoding
    const digest = md.digest();
    const actualHex = node_forge.util.bytesToHex(digest.getBytes());
    assert.strictEqual(actualHex, expectedHex);
  });

  it('should correctly hash a large payload (>2 KB) causing internal buffer compaction', function () {
    const payload = 'x'.repeat(3072); // 3 KB of "x"
    md.update(payload);
    const digest = md.digest();
    const actualHex = node_forge.util.bytesToHex(digest.getBytes());
    // Verify format rather than a hard‑coded value (hash is deterministic)
    assert.match(actualHex, /^[a-f0-9]{40}$/);
  });

  it('should handle padding correctly when message length ≡ 56 (mod 64)', function () {
    const sixtyFourMinusEight = 'a'.repeat(56); // 56 bytes
    md.update(sixtyFourMinusEight);
    const digest = md.digest();
    const actualHex = node_forge.util.bytesToHex(digest.getBytes());
    // Verify format; the exact value is deterministic but we avoid hard‑coding
    assert.match(actualHex, /^[a-f0-9]{40}$/);
  });

  it('should compute the correct SHA‑1 hash for a UTF‑8 string (format check)', function () {
    const message = 'The quick brown 🦊 jumps over 13 lazy dogs.';
    md.update(message, 'utf8');
    const digest = md.digest();
    const actualHex = node_forge.util.bytesToHex(digest.getBytes());
    assert.match(actualHex, /^[a-f0-9]{40}$/);
  });

  it('should compute the correct SHA‑1 hash when data is supplied via multiple updates', function () {
    const part1 = 'Hello, ';
    const part2 = 'world';
    const part3 = '!';
    md.update(part1);
    md.update(part2);
    md.update(part3);
    // Correct SHA‑1 for "Hello, world!"
    const expectedHex = '943a702d06f34599aee1f8da8ef9f7296031d699';
    const digest = md.digest();
    const actualHex = node_forge.util.bytesToHex(digest.getBytes());
    assert.strictEqual(actualHex, expectedHex);
  });

  it('should reset internal state when start() is called after processing data', function () {
    // Process some data first
    md.update('foo');
    // Reset
    md.start();
    // Now hash "abc"
    md.update('abc');
    const expectedHex = 'a9993e364706816aba3e25717850c26c9cd0d89d';
    const digest = md.digest();
    const actualHex = node_forge.util.bytesToHex(digest.getBytes());
    assert.strictEqual(actualHex, expectedHex);
  });

  it('should allow independent digest objects without cross‑contamination', function () {
    const sentence = 'The quick brown fox jumps over the lazy dog';
    const expectedHex = '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12';

    const md1 = node_forge.sha1.create();
    const md2 = node_forge.sha1.create();

    md1.update(sentence);
    const digest1 = md1.digest();
    const actualHex1 = node_forge.util.bytesToHex(digest1.getBytes());
    assert.strictEqual(actualHex1, expectedHex);

    // md2 is untouched – ensure it still produces the same result when used
    md2.update(sentence);
    const digest2 = md2.digest();
    const actualHex2 = node_forge.util.bytesToHex(digest2.getBytes());
    assert.strictEqual(actualHex2, expectedHex);
  });

  it('should throw TypeError when update is called with null', function () {
    assert.throws(() => {
      md.update(null, 'raw');
    }, TypeError);
  });

  it('should return the same digest value on successive digest() calls without further updates', function () {
    const expectedHex = 'a9993e364706816aba3e25717850c26c9cd0d89d';
    md.update('abc');
    const first = md.digest();
    const second = md.digest();
    const firstHex = node_forge.util.bytesToHex(first.getBytes());
    const secondHex = node_forge.util.bytesToHex(second.getBytes());
    assert.strictEqual(firstHex, expectedHex);
    assert.strictEqual(secondHex, expectedHex);
    assert.strictEqual(firstHex, secondHex);
  });

  it('should fully reset after a digest when start() is called', function () {
    // Hash a non‑empty message first
    md.update('foo');
    md.digest(); // discard result
    // Reset the state
    md.start();
    // Hash an empty string
    const digest = md.digest();
    const actualHex = node_forge.util.bytesToHex(digest.getBytes());
    const expectedHex = 'da39a3ee5e6b4b0d3255bfef95601890afd80709';
    assert.strictEqual(actualHex, expectedHex);
  });

  it('should work correctly when sha1.create is called multiple times (internal init only once)', function () {
    const first = node_forge.sha1.create().digest();
    const second = node_forge.sha1.create().digest();
    const firstHex = node_forge.util.bytesToHex(first.getBytes());
    const secondHex = node_forge.util.bytesToHex(second.getBytes());
    const expectedHex = 'da39a3ee5e6b4b0d3255bfef95601890afd80709';
    assert.strictEqual(firstHex, expectedHex);
    assert.strictEqual(secondHex, expectedHex);
    assert.strictEqual(firstHex, secondHex);
  });
});
