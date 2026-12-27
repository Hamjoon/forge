const assert = require('assert');
const node_forge = require('node-forge');

describe('mgf1.create', function () {
  let md;   // message‑digest instance used by the MGF1 object
  let mgf;  // the MGF1 object under test

  // Runs once before the whole suite
  before(function () {
    // No global setup required for this module
  });

  // Runs before each individual test
  beforeEach(function () {
    // Use SHA‑1 for deterministic, well‑known digest length (20 bytes)
    md = node_forge.md.sha1.create();
    // Create a fresh MGF1 instance for every test so state does not leak
    mgf = node_forge.mgf1.create(md);
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly clear references – not strictly necessary but keeps the
    // test environment tidy.
    md = null;
    mgf = null;
  });

  // Runs once after the whole suite
  after(function () {
    // No global teardown required
  });

  /**
   * Helper that reproduces the MGF1 algorithm using only the digest API.
   * This is used to compute the expected mask without calling the
   * implementation under test.
   */
  function expectedMask(seed, maskLen, digest) {
    const hLen = digest.digestLength;
    const len = Math.ceil(maskLen / hLen);
    const t = new node_forge.util.ByteBuffer();

    for (let i = 0; i < len; ++i) {
      // I2OSP(i, 4) – 4‑byte big‑endian representation
      const c = new node_forge.util.ByteBuffer();
      c.putInt32(i);

      digest.start();
      digest.update(seed + c.getBytes());
      t.putBuffer(digest.digest());
    }

    // Truncate to the exact mask length
    t.truncate(t.length() - maskLen);
    return t.getBytes();
  }

  it('should generate a mask of length equal to the digest length (single block)', function () {
    const seed = 'testseed';
    const maskLen = md.digestLength; // 20 bytes for SHA‑1

    const mask = mgf.generate(seed, maskLen);
    const expected = expectedMask(seed, maskLen, md);

    assert.strictEqual(mask, expected, 'Mask does not match expected single‑block output');
  });

  it('should generate a mask longer than one digest block (multiple blocks)', function () {
    const seed = 'anotherSeed';
    const maskLen = md.digestLength * 2 + 5; // 45 bytes, forces three blocks, last truncated

    const mask = mgf.generate(seed, maskLen);
    const expected = expectedMask(seed, maskLen, md);

    assert.strictEqual(mask, expected, 'Mask does not match expected multi‑block output');
  });

  it('should return an empty string when maskLen is zero', function () {
    const seed = 'anyseed';
    const mask = mgf.generate(seed, 0);
    assert.strictEqual(mask, '', 'Mask for zero length should be empty string');
  });

  it('should not modify the original seed string', function () {
    const seed = 'immutableSeed';
    const seedCopy = seed; // strings are immutable, but we keep a reference
    mgf.generate(seed, 10);
    assert.strictEqual(seed, seedCopy, 'Seed string was altered by generate()');
  });

    it('maskLen = 0 should return empty string (any seed)', function () {
          const mask = mgf.generate('', 0);
          assert.strictEqual(mask, '');
        });

    it('maskLen < digest length (single block, truncation)', function () {
          const seed = 'test';
          const maskLen = 10;
          const mask = mgf.generate(seed, maskLen);
          const expected = expectedMask(seed, maskLen, md);
          assert.strictEqual(mask.length, maskLen);
          assert.strictEqual(mask, expected);
        });

    it('maskLen == digest length (exact single block)', function () {
          const seed = 'test';
          const maskLen = md.digestLength; // 20
          const mask = mgf.generate(seed, maskLen);
          const expected = expectedMask(seed, maskLen, md);
          assert.strictEqual(mask, expected);
        });

    it('maskLen > digest length but not a multiple (multi‑block, truncation)', function () {
          const seed = 'test';
          const maskLen = 30; // 20 + 10
          const mask = mgf.generate(seed, maskLen);
          const expected = expectedMask(seed, maskLen, md);
          assert.strictEqual(mask.length, maskLen);
          assert.strictEqual(mask, expected);
        });

    it('maskLen is an exact multiple of digest length (multi‑block, no truncation)', function () {
          const seed = 'test';
          const maskLen = 40; // 2 * 20
          const mask = mgf.generate(seed, maskLen);
          const expected = expectedMask(seed, maskLen, md);
          assert.strictEqual(mask.length, maskLen);
          assert.strictEqual(mask, expected);
        });

    it('SHA‑256, maskLen == digest length (32 bytes)', function () {
          const md = node_forge.md.sha256.create();
          const mgf = node_forge.mgf1.create(md);
          const seed = 'abc';
          const maskLen = md.digestLength; // 32
          const mask = mgf.generate(seed, maskLen);
          const expected = expectedMask(seed, maskLen, md);
          assert.strictEqual(mask, expected);
        });

    it('SHA‑256, maskLen requiring two iterations (48 bytes)', function () {
          const md = node_forge.md.sha256.create();
          const mgf = node_forge.mgf1.create(md);
          const seed = 'abc';
          const maskLen = 48;
          const mask = mgf.generate(seed, maskLen);
          const expected = expectedMask(seed, maskLen, md);
          assert.strictEqual(mask, expected);
        });

    it('MD5 (digestLength 16) with maskLen 30 (two iterations, truncation)', function () {
          const md = node_forge.md.md5.create();
          const mgf = node_forge.mgf1.create(md);
          const seed = 'abc';
          const maskLen = 30;
          const mask = mgf.generate(seed, maskLen);
          const expected = expectedMask(seed, maskLen, md);
          assert.strictEqual(mask.length, maskLen);
          assert.strictEqual(mask, expected);
        });

    it('maskLen = -0 should behave like zero and return empty string', function () {
          const mask = mgf.generate('test', -0);
          assert.strictEqual(mask, '');
        });

    it('maskLen negative (e.g., -1) should throw RangeError', function () {
          assert.throws(() => {
            mgf.generate('test', -1);
          }, RangeError);
        });

    it('maskLen non‑integer (floating point) should throw TypeError', function () {
          assert.throws(() => {
            mgf.generate('foo', 10.5);
          }, TypeError);
        });

    it('maskLen NaN should throw TypeError', function () {
          assert.throws(() => {
            mgf.generate('test', NaN);
          }, TypeError);
        });

    it('maskLen Infinity should throw RangeError', function () {
          assert.throws(() => {
            mgf.generate('test', Infinity);
          }, RangeError);
        });

    it('maskLen as numeric string should throw TypeError', function () {
          assert.throws(() => {
            mgf.generate('test', '20');
          }, TypeError);
        });

    it('should call md.start() once per counter iteration', function () {
          // Mock MD object that records start() calls
          const mockMD = {
            digestLength: 20,
            startCalls: [],
            counter: 0,
            start() {
              this.startCalls.push(this.counter);
            },
            update() { /* no‑op */ },
            digest() {
              // Return an empty ByteBuffer; content is irrelevant for this test
              return new node_forge.util.ByteBuffer();
            }
          };
          const mgf = node_forge.mgf1.create(mockMD);
          const mask = mgf.generate('seed', 45); // ceil(45/20) = 3 iterations
          assert.strictEqual(mockMD.startCalls.length, 3);
        });

    it('should concatenate seed with 4‑byte big‑endian counter', function () {
          const mockMD = {
            digestLength: 20,
            startCalls: [],
            updateCalls: [],
            counter: 0,
            start() {
              this.startCalls.push(this.counter);
            },
            update(data) {
              this.updateCalls.push(data);
            },
            digest() {
              return new node_forge.util.ByteBuffer();
            }
          };
          const mgf = node_forge.mgf1.create(mockMD);
          mgf.generate('seed', 45); // three iterations
    
          // Expected concatenated strings (seed + I2OSP(counter,4))
          const expected0 = 'seed' + '\x00\x00\x00\x00';
          const expected1 = 'seed' + '\x00\x00\x00\x01';
          const expected2 = 'seed' + '\x00\x00\x00\x02';
    
          assert.strictEqual(mockMD.updateCalls.length, 3);
          assert.strictEqual(mockMD.updateCalls[0], expected0);
          assert.strictEqual(mockMD.updateCalls[1], expected1);
          assert.strictEqual(mockMD.updateCalls[2], expected2);
        });

    it('null md should throw TypeError', function () {
          assert.throws(() => {
            const mgf = node_forge.mgf1.create(null);
            mgf.generate('test', 10);
          }, TypeError);
        });

    it('undefined md should throw TypeError', function () {
          assert.throws(() => {
            const mgf = node_forge.mgf1.create(undefined);
            mgf.generate('test', 10);
          }, TypeError);
        });

    it('md missing start() should throw TypeError', function () {
          const badMD = { digestLength: 20 };
          assert.throws(() => {
            const mgf = node_forge.mgf1.create(badMD);
            mgf.generate('seed', 15);
          }, TypeError);
        });

    it('md missing update() should throw TypeError', function () {
          const badMD = {
            digestLength: 20,
            start() {}
          };
          assert.throws(() => {
            const mgf = node_forge.mgf1.create(badMD);
            mgf.generate('seed', 15);
          }, TypeError);
        });

    it('md missing digest() should throw TypeError', function () {
          const badMD = {
            digestLength: 20,
            start() {},
            update() {}
          };
          assert.throws(() => {
            const mgf = node_forge.mgf1.create(badMD);
            mgf.generate('seed', 15);
          }, TypeError);
        });

    it('md missing digestLength property should throw TypeError', function () {
          const badMD = {
            start() {},
            update() {},
            digest() {
              return new node_forge.util.ByteBuffer();
            }
            // no digestLength
          };
          assert.throws(() => {
            const mgf = node_forge.mgf1.create(badMD);
            mgf.generate('seed', 15);
          }, TypeError);
        });

    it('digestLength == 0 should throw RangeError (prevent infinite loop)', function () {
          const zeroMD = {
            digestLength: 0,
            start() {},
            update() {},
            digest() {
              return new node_forge.util.ByteBuffer();
            }
          };
          const mgf = node_forge.mgf1.create(zeroMD);
          assert.throws(() => {
            mgf.generate('seed', 10);
          }, RangeError);
        });

    it('non‑numeric digestLength should throw TypeError', function () {
          const badMD = {
            digestLength: 'abc',
            start() {},
            update() {},
            digest() {
              return new node_forge.util.ByteBuffer();
            }
          };
          const mgf = node_forge.mgf1.create(badMD);
          assert.throws(() => {
            mgf.generate('seed', 10);
          }, TypeError);
        });

    it('empty seed with maskLen > 0 should still produce correct length', function () {
          const maskLen = 15;
          const mask = mgf.generate('', maskLen);
          const expected = expectedMask('', maskLen, md);
          assert.strictEqual(mask.length, maskLen);
          assert.strictEqual(mask, expected);
        });

    it('generate() must not modify the original seed string', function () {
          const md = node_forge.md.sha1.create();
          const mgf = node_forge.mgf1.create(md);
          const seed = 'immutableSeed';
          const seedCopy = seed;
          mgf.generate(seed, 10);
          assert.strictEqual(seed, seedCopy);
        });
});
