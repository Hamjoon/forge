/**
 * Mocha test suite for the `mgf1` module (node-forge/lib/mgf1.js)
 *
 * The tests cover:
 *   1. Exported API extraction
 *   2. Basic functionality of `create` and the generated `generate` method
 *   3. Edge‑case handling (zero length, empty seed, large masks, different digests)
 *   4. Defensive checks for invalid arguments
 *
 * Run with:
 *   $ mocha mgf1.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const mgf1 = require('node-forge/lib/mgf1');

// -----------------------------------------------------------------------------
// 1. Exported functions (signature extraction)
// -----------------------------------------------------------------------------
/*
 * Exported object: mgf1
 *   - mgf1.create(md) → { generate(seed:string, maskLen:number):string }
 *
 * The `md` argument must be a Forge message‑digest object that implements:
 *   • md.digestLength   (number, e.g. 20 for SHA‑1, 32 for SHA‑256)
 *   • md.start()
 *   • md.update(data:string)
 *   • md.digest() → ByteBuffer
 *
 * The returned object has a single method:
 *   generate(seed, maskLen)
 *     • seed: string (the seed for mask generation)
 *     • maskLen: number (desired mask length in bytes)
 *     • returns: string (binary mask, length = maskLen)
 */
 
// -----------------------------------------------------------------------------
// Helper: reference implementation (identical to the library code) used for
//          building expected values in the tests.
// -----------------------------------------------------------------------------
function referenceMgf1Generate(md, seed, maskLen) {
  const t = new forge.util.ByteBuffer();
  const len = Math.ceil(maskLen / md.digestLength);
  for (let i = 0; i < len; ++i) {
    const c = new forge.util.ByteBuffer();
    c.putInt32(i);
    md.start();
    md.update(seed + c.getBytes());
    t.putBuffer(md.digest());
  }
  t.truncate(t.length() - maskLen);
  return t.getBytes();
}

// -----------------------------------------------------------------------------
// 2. Basic test cases
// -----------------------------------------------------------------------------
describe('mgf1 module - basic API', function () {
  it('should export a create function', function () {
    assert.strictEqual(typeof mgf1.create, 'function');
  });

  it('create should return an object with a generate method', function () {
    const md = forge.md.sha1.create();
    const mgf = mgf1.create(md);
    assert.strictEqual(typeof mgf, 'object');
    assert.strictEqual(typeof mgf.generate, 'function');
  });
});

describe('mgf1.generate - basic functionality', function () {
  const md = forge.md.sha1.create(); // SHA‑1 → digestLength = 20

  it('should produce a mask of the requested length', function () {
    const mgf = mgf1.create(md);
    const mask = mgf.generate('test-seed', 30);
    assert.strictEqual(mask.length, 30);
  });

  it('should match the reference implementation (SHA‑1, small mask)', function () {
    const mgf = mgf1.create(md);
    const seed = 'abc';
    const maskLen = 25;
    const mask = mgf.generate(seed, maskLen);
    const expected = referenceMgf1Generate(md, seed, maskLen);
    assert.strictEqual(mask, expected);
  });

  it('should correctly handle maskLen that spans multiple digest blocks', function () {
    const mgf = mgf1.create(md);
    const seed = 'multi‑block';
    const maskLen = md.digestLength * 3 + 7; // 3 full blocks + 7 bytes
    const mask = mgf.generate(seed, maskLen);
    const expected = referenceMgf1Generate(md, seed, maskLen);
    assert.strictEqual(mask, expected);
  });
});

// -----------------------------------------------------------------------------
// 3. Edge‑case & exception handling tests
// -----------------------------------------------------------------------------
describe('mgf1.generate - edge cases', function () {
  const sha1 = forge.md.sha1.create();
  const sha256 = forge.md.sha256.create(); // digestLength = 32

  it('maskLen = 0 should return an empty string', function () {
    const mgf = mgf1.create(sha1);
    const mask = mgf.generate('any-seed', 0);
    assert.strictEqual(mask, '');
  });

  it('empty seed should still produce a deterministic mask', function () {
    const mgf = mgf1.create(sha1);
    const mask = mgf.generate('', 20);
    const expected = referenceMgf1Generate(sha1, '', 20);
    assert.strictEqual(mask, expected);
  });

  it('different digest algorithms produce different masks', function () {
    const mgfSha1 = mgf1.create(sha1);
    const mgfSha256 = mgf1.create(sha256);
    const seed = 'algorithm‑test';
    const maskLen = 40;

    const mask1 = mgfSha1.generate(seed, maskLen);
    const mask2 = mgfSha256.generate(seed, maskLen);

    assert.notStrictEqual(mask1, mask2);
    assert.strictEqual(mask1.length, maskLen);
    assert.strictEqual(mask2.length, maskLen);
  });

  it('large maskLen (e.g., 5000 bytes) should complete without error', function () {
    this.timeout(5000); // allow extra time for large computation
    const mgf = mgf1.create(sha256);
    const mask = mgf.generate('large‑test', 5000);
    assert.strictEqual(mask.length, 5000);
  });

  it('negative maskLen should behave gracefully (return empty string)', function () {
    const mgf = mgf1.create(sha1);
    const mask = mgf.generate('neg', -10);
    // The implementation does not explicitly throw; it ends up truncating to 0.
    assert.strictEqual(mask, '');
  });

  it('non‑integer maskLen should be coerced via Math.ceil', function () {
    const mgf = mgf1.create(sha1);
    const mask = mgf.generate('float', 10.3); // ceil(10.3/20) = 1 iteration
    assert.strictEqual(mask.length, 10); // result is truncated to floor(maskLen)
  });

  it('passing undefined as md to create should throw a TypeError', function () {
    assert.throws(() => {
      mgf1.create(undefined);
    }, TypeError);
  });

  it('passing an object without digestLength should throw a TypeError', function () {
    const badMd = { start: () => {}, update: () => {}, digest: () => {} };
    assert.throws(() => {
      const mgf = mgf1.create(badMd);
      mgf.generate('seed', 10);
    }, TypeError);
  });

  it('seed argument that is not a string should be converted to string (no crash)', function () {
    const mgf = mgf1.create(sha1);
    const mask = mgf.generate(12345, 20); // number will be concatenated as string
    const expected = referenceMgf1Generate(sha1, '12345', 20);
    assert.strictEqual(mask, expected);
  });
});
