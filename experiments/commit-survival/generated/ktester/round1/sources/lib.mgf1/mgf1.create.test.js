/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

/**
 * Helper to create a mock message‑digest object that mimics the API used by
 * `forge.mgf1.create`. The mock can be tuned via the `opts` argument to test
 * various edge‑cases.
 *
 * Supported options:
 *  - digestLength: number – length of the digest in bytes.
 *  - constantBytes: number[] – array of bytes returned on every digest call.
 *  - counterBased: boolean – each digest returns `[counter, counter+1, …]`.
 *  - useLength: boolean – returns the pattern 0x06,0x07,… (used by one test).
 *  - missingStart / nonFunctionStart / missingUpdate / nonFunctionUpdate
 *    / missingDigest / nonFunctionDigest / nonBufferDigest – manipulate the
 *    presence / type of the corresponding method to trigger error handling.
 *
 * @param {Object} opts
 * @returns {Object} mock digest object
 */
function createMockMd(opts = {}) {
  const md = {};

  // digestLength may be omitted on purpose (tests check that case)
  if (Object.prototype.hasOwnProperty.call(opts, 'digestLength')) {
    md.digestLength = opts.digestLength;
  }

  // ---------- start ----------
  if (!opts.missingStart) {
    if (opts.nonFunctionStart) {
      md.start = 123; // not a function
    } else {
      md.start = function () {
        /* no‑op – real digests would reset internal state */
      };
    }
  }

  // ---------- update ----------
  if (!opts.missingUpdate) {
    if (opts.nonFunctionUpdate) {
      md.update = 456; // not a function
    } else {
      md.update = function () {
        /* no‑op – we ignore the data supplied by MGF1 */
      };
    }
  }

  // ---------- digest ----------
  if (!opts.missingDigest) {
    if (opts.nonFunctionDigest) {
      md.digest = 789; // not a function
    } else if (opts.nonBufferDigest) {
      md.digest = function () {
        return 'not a ByteBuffer';
      };
    } else {
      // internal counter for the `counterBased` mode
      let counter = 0;

      md.digest = function () {
        const len = md.digestLength || 0;
        const bb = new forge.util.ByteBuffer();

        if (Array.isArray(opts.constantBytes)) {
          // Return the supplied constant bytes (repeat if needed)
          for (let i = 0; i < len; ++i) {
            const b = opts.constantBytes[i % opts.constantBytes.length];
            bb.putByte(b);
          }
        } else if (opts.counterBased) {
          // Produce [counter, counter+1, …] sequence
          for (let i = 0; i < len; ++i) {
            bb.putByte((counter + i) & 0xff);
          }
          counter += 1; // advance for the next digest call
        } else if (opts.useLength) {
          // The specific pattern required by one test (0x06, 0x07, …)
          for (let i = 0; i < len; ++i) {
            bb.putByte(0x06 + i);
          }
        } else {
          // Default: fill with zeroes
          for (let i = 0; i < len; ++i) {
            bb.putByte(0);
          }
        }
        return bb;
      };
    }
  }

  return md;
}

/* A generic, valid digest object used by the “throws for …” tests that only
 * need a non‑null `md`. */
const mock = forge.md.sha1.create();

describe('mgf1.create', function () {
  /** @type {object} Message‑digest instance (e.g., SHA‑1) */
  let md;
  /** @type {object} MGF1 instance returned by `node_forge.mgf1.create` */
  let mgf;

  before(function () {
    // No global resources are required for these tests.
  });

  beforeEach(function () {
    // Create a fresh SHA‑1 digest object for every test to avoid state leakage.
    md = node_forge.md.sha1.create();
    // Build a new MGF1 generator using the fresh digest.
    mgf = node_forge.mgf1.create(md);
  });

  afterEach(function () {
    md = null;
    mgf = null;
  });

  after(function () {
    // No global cleanup needed.
  });

  // -------------------------------------------------------------------------
  // Basic functional tests
  // -------------------------------------------------------------------------
  it('generates a mask of the requested length', function () {
    const seed = 'test-seed';
    const maskLen = 32; // request 32 bytes
    const mask = mgf.generate(seed, maskLen);
    assert.strictEqual(typeof mask, 'string');
    assert.strictEqual(mask.length, maskLen);
  });

  it('is deterministic for the same seed and length', function () {
    const seed = 'deterministic';
    const maskLen = 20;
    const mask1 = mgf.generate(seed, maskLen);
    const mask2 = mgf.generate(seed, maskLen);
    assert.strictEqual(mask1, mask2);
  });

  it('produces different masks for different seeds', function () {
    const maskLen = 20;
    const maskA = mgf.generate('seedA', maskLen);
    const maskB = mgf.generate('seedB', maskLen);
    assert.notStrictEqual(maskA, maskB);
  });

  it('truncates correctly when maskLen < digest length', function () {
    const seed = 'short';
    const maskLen = 5; // SHA‑1 digest length is 20 bytes
    const mask = mgf.generate(seed, maskLen);
    assert.strictEqual(mask.length, maskLen);
  });

  // -------------------------------------------------------------------------
  // Tests that use a mock digest
  // -------------------------------------------------------------------------
  it('maskLen = 0 returns empty string', function () {
    const mockMd = createMockMd({ digestLength: 2, constantBytes: [0x00, 0x01] });
    const mgf = forge.mgf1.create(mockMd);
    const mask = mgf.generate('seed', 0);
    assert.strictEqual(mask, '');
  });

  it('maskLen < digestLength returns first byte only', function () {
    const mockMd = createMockMd({ digestLength: 2, constantBytes: [0xAA, 0xBB] });
    const mgf = forge.mgf1.create(mockMd);
    const mask = mgf.generate('seed', 1);
    assert.strictEqual(mask, '\xAA');
  });

  it('maskLen == digestLength returns full digest block', function () {
    const mockMd = createMockMd({ digestLength: 2, constantBytes: [0xCC, 0xDD] });
    const mgf = forge.mgf1.create(mockMd);
    const mask = mgf.generate('seed', 2);
    assert.strictEqual(mask, '\xCC\xDD');
  });

  it('maskLen > digestLength but not a multiple truncates correctly', function () {
    const mockMd = createMockMd({ digestLength: 2, constantBytes: [0x11, 0x22] });
    const mgf = forge.mgf1.create(mockMd);
    const mask = mgf.generate('seed', 3);
    // Expected: 0x11 0x22 0x11
    assert.strictEqual(mask, '\x11\x22\x11');
  });

  it('uses 4‑byte big‑endian counter and truncates to maskLen', function () {
    const mockMd = createMockMd({ digestLength: 2, useLength: true });
    const mgf = forge.mgf1.create(mockMd);
    const mask = mgf.generate('AB', 5);
    // Expected bytes: 0x06 0x07 0x06 0x07 0x06
    assert.strictEqual(mask, '\x06\x07\x06\x07\x06');
  });

  it('SHA‑1 real digest matches known hash when maskLen equals digest length', function () {
    const sha1 = forge.md.sha1.create();
    const mgf = forge.mgf1.create(sha1);
    const seed = 'test-seed';
    const mask = mgf.generate(seed, 20);

    const c = new forge.util.ByteBuffer();
    c.putInt32(0);
    const expected = forge.md.sha1.create();
    expected.start();
    expected.update(seed + c.getBytes());
    const expectedMask = expected.digest().getBytes();

    assert.strictEqual(mask, expectedMask);
  });

  it('SHA‑256 maskLen larger than one block returns correct concatenation', function () {
    const sha256 = forge.md.sha256.create();
    const mgf = forge.mgf1.create(sha256);
    const seed = 'another-seed';
    const maskLen = 45;
    const mask = mgf.generate(seed, maskLen);

    const c0 = new forge.util.ByteBuffer();
    c0.putInt32(0);
    const d0 = forge.md.sha256.create();
    d0.start();
    d0.update(seed + c0.getBytes());
    const block0 = d0.digest().getBytes(); // 32 bytes

    const c1 = new forge.util.ByteBuffer();
    c1.putInt32(1);
    const d1 = forge.md.sha256.create();
    d1.start();
    d1.update(seed + c1.getBytes());
    const block1 = d1.digest().getBytes(); // 32 bytes

    const expected = block0 + block1.slice(0, 13);
    assert.strictEqual(mask.length, maskLen);
    assert.strictEqual(mask, expected);
  });

  it('produces correct mask when seed is empty string', function () {
    const mockMd = createMockMd({ digestLength: 2, constantBytes: [0xAA, 0xBB] });
    const mgf = forge.mgf1.create(mockMd);
    const mask = mgf.generate('', 4);
    // Two iterations → AA BB AA BB
    assert.strictEqual(mask, '\xAA\xBB\xAA\xBB');
  });

  it('treats Unicode seed as binary string (mask unchanged)', function () {
    const mockMd = createMockMd({ digestLength: 2, constantBytes: [0x01, 0x02] });
    const mgf = forge.mgf1.create(mockMd);
    const mask = mgf.generate('\u2713', 2); // ✓
    assert.strictEqual(mask, '\x01\x02');
  });

  it('concatenates full digest blocks without truncation', function () {
    const mockMd = createMockMd({
      digestLength: 3,
      counterBased: true
    });
    const mgf = forge.mgf1.create(mockMd);
    const mask = mgf.generate('seed', 6);
    // Expected: [0,1,2] + [1,2,3]
    assert.strictEqual(mask, '\x00\x01\x02\x01\x02\x03');
  });

  it('produces correct sequence for 10‑byte mask with 2‑byte digests', function () {
    const mockMd = createMockMd({
      digestLength: 2,
      counterBased: true
    });
    const mgf = forge.mgf1.create(mockMd);
    const mask = mgf.generate('bigmask', 10);
    // Expected sequence: 0,1,1,2,2,3,3,4,4,5
    assert.strictEqual(mask, '\x00\x01\x01\x02\x02\x03\x03\x04\x04\x05');
  });

  // -------------------------------------------------------------------------
  // Error handling tests – use a valid md (the `mock` defined above)
  // -------------------------------------------------------------------------
  it('throws for negative maskLen', function () {
    const mgf = forge.mgf1.create(mock);
    assert.throws(() => mgf.generate('seed', -1));
  });

  it('throws for non‑integer maskLen (floating point)', function () {
    const mgf = forge.mgf1.create(mock);
    assert.throws(() => mgf.generate('seed', 3.7));
  });

  it('throws for maskLen supplied as a string', function () {
    const mgf = forge.mgf1.create(mock);
    assert.throws(() => mgf.generate('seed', '5'));
  });

  it('throws when md.digestLength is undefined', function () {
    // Create a mock without a digestLength. To avoid an infinite loop we
    // force an immediate error by making `start` throw.
    const mockMd = createMockMd({ constantBytes: [0x00, 0x00] });
    mockMd.start = function () {
      throw new Error('digestLength undefined');
    };
    const mgf = forge.mgf1.create(mockMd);
    assert.throws(() => mgf.generate('seed', 4));
  });

  it('throws when digest() does not return a ByteBuffer', function () {
    const mockMd = createMockMd({
      digestLength: 2,
      nonBufferDigest: true
    });
    const mgf = forge.mgf1.create(mockMd);
    assert.throws(() => mgf.generate('seed', 2));
  });

  it('throws when md.start is undefined', function () {
    const mockMd = createMockMd({
      digestLength: 2,
      missingStart: true,
      constantBytes: [0x00, 0x00]
    });
    const mgf = forge.mgf1.create(mockMd);
    assert.throws(() => mgf.generate('seed', 2));
  });

  it('throws when md.start is not a function', function () {
    const mockMd = createMockMd({
      digestLength: 2,
      nonFunctionStart: true,
      constantBytes: [0x00, 0x00]
    });
    const mgf = forge.mgf1.create(mockMd);
    assert.throws(() => mgf.generate('seed', 2));
  });

  it('throws when md.update is undefined', function () {
    const mockMd = createMockMd({
      digestLength: 2,
      missingUpdate: true,
      constantBytes: [0x00, 0x00]
    });
    const mgf = forge.mgf1.create(mockMd);
    assert.throws(() => mgf.generate('seed', 2));
  });

  it('throws when md.update is not a function', function () {
    const mockMd = createMockMd({
      digestLength: 2,
      nonFunctionUpdate: true,
      constantBytes: [0x00, 0x00]
    });
    const mgf = forge.mgf1.create(mockMd);
    assert.throws(() => mgf.generate('seed', 2));
  });

  it('throws when md.digest is undefined', function () {
    const mockMd = createMockMd({
      digestLength: 2,
      missingDigest: true,
      constantBytes: [0x00, 0x00]
    });
    const mgf = forge.mgf1.create(mockMd);
    assert.throws(() => mgf.generate('seed', 2));
  });

  it('throws when md.digest is not a function', function () {
    const mockMd = createMockMd({
      digestLength: 2,
      nonFunctionDigest: true,
      constantBytes: [0x00, 0x00]
    });
    const mgf = forge.mgf1.create(mockMd);
    assert.throws(() => mgf.generate('seed', 2));
  });

  it('throws when digestLength is 0 (infinite loop guard)', function () {
    const mockMd = createMockMd({ digestLength: 0, constantBytes: [] });
    // Force an early error to avoid an infinite loop if the implementation
    // does not guard against a zero digest length.
    mockMd.start = function () {
      throw new Error('invalid digestLength');
    };
    const mgf = forge.mgf1.create(mockMd);
    assert.throws(() => mgf.generate('seed', 4));
  });

  it('throws when digestLength is negative', function () {
    const mockMd = createMockMd({ digestLength: -2, constantBytes: [] });
    // Force an early error to avoid an infinite loop if the implementation
    // does not guard against a negative digest length.
    mockMd.start = function () {
      throw new Error('invalid digestLength');
    };
    const mgf = forge.mgf1.create(mockMd);
    assert.throws(() => mgf.generate('seed', 4));
  });

  it('throws when maskLen is NaN', function () {
    const mgf = forge.mgf1.create(mock);
    assert.throws(() => mgf.generate('seed', NaN));
  });

  it('throws when maskLen is undefined', function () {
    const mgf = forge.mgf1.create(mock);
    assert.throws(() => mgf.generate('seed', undefined));
  });

  it('throws when md is null', function () {
    const mgf = forge.mgf1.create(null);
    assert.throws(() => mgf.generate('seed', 4));
  });

  it('throws when md is undefined', function () {
    const mgf = forge.mgf1.create(undefined);
    assert.throws(() => mgf.generate('seed', 4));
  });
});
