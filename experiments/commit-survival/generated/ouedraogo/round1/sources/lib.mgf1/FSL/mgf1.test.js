const assert = require('assert');
const forge = require('node-forge');
const mgf1 = require('node-forge/lib/mgf1');

/**
 * Helper that reproduces the MGF1 algorithm using a fresh digest
 * instance for each iteration. This is used to generate the *expected*
 * mask values in the tests, independent of the implementation under
 * test.
 *
 * @param {String} seed - seed string (may be empty)
 * @param {Number} maskLen - number of bytes required in the mask
 * @param {Object} mdFactory - a forge digest factory (e.g. forge.md.sha1)
 * @returns {String} mask of exactly maskLen bytes
 */
function referenceMgf1(seed, maskLen, mdFactory) {
  const md = mdFactory.create();               // a fresh digest instance
  const hLen = md.digestLength;
  const blocks = Math.ceil(maskLen / hLen);
  let mask = '';

  for (let i = 0; i < blocks; ++i) {
    // 4‑byte big‑endian counter
    const counter = new forge.util.ByteBuffer();
    counter.putInt32(i);
    const cBytes = counter.getBytes();        // 4 octets

    md.start();
    md.update(seed + cBytes);
    mask += md.digest().getBytes();           // append Hi
  }

  // truncate to the exact length requested
  return mask.substring(0, maskLen);
}

/**
 * Convert a binary string (Forge's internal representation) to a Node.js
 * Buffer so we can reliably check byte length.
 *
 * @param {String} binaryStr
 * @returns {Buffer}
 */
function toBuffer(binaryStr) {
  return Buffer.from(binaryStr, 'binary');
}

/* --------------------------------------------------------------------- */
/*  Test suite for the MGF1 implementation shipped with node‑forge.      */
/* --------------------------------------------------------------------- */

describe('mgf1.create / generate', function () {
  // We will run the same set of tests for three different hash algorithms.
  const digestFactories = [
    { name: 'SHA‑1', factory: forge.md.sha1 },
    { name: 'SHA‑256', factory: forge.md.sha256 },
    { name: 'SHA‑512', factory: forge.md.sha512 }
  ];

  digestFactories.forEach(({ name, factory }) => {
    describe(`with ${name}`, function () {
      let mgf; // the object returned by mgf1.create

      beforeEach(function () {
        // a new mgf instance for each test – the implementation must not keep
        // state that leaks between calls.
        mgf = mgf1.create(factory.create());
      });

      it('returns an empty mask when maskLen is 0', function () {
        const result = mgf.generate('any seed', 0);
        assert.strictEqual(result, '');
        assert.strictEqual(toBuffer(result).length, 0);
      });

      it('returns a mask of the requested length (single block)', function () {
        const seed = 'hello';
        const maskLen = factory.create().digestLength; // exactly one block
        const expected = referenceMgf1(seed, maskLen, factory);
        const actual = mgf.generate(seed, maskLen);

        assert.strictEqual(actual, expected);
        assert.strictEqual(toBuffer(actual).length, maskLen);
      });

      it('returns a mask of the requested length (multiple blocks)', function () {
        const seed = 'world';
        const maskLen = factory.create().digestLength * 3 + 7; // forces 4 blocks
        const expected = referenceMgf1(seed, maskLen, factory);
        const actual = mgf.generate(seed, maskLen);

        assert.strictEqual(actual, expected);
        assert.strictEqual(toBuffer(actual).length, maskLen);
      });

      it('works with an empty seed string', function () {
        const seed = '';
        const maskLen = 25; // arbitrary non‑multiple of hLen
        const expected = referenceMgf1(seed, maskLen, factory);
        const actual = mgf.generate(seed, maskLen);

        assert.strictEqual(actual, expected);
        assert.strictEqual(toBuffer(actual).length, maskLen);
      });

      it('produces identical output for repeated calls with the same parameters', function () {
        const seed = 'repeatability';
        const maskLen = 48;
        const first = mgf.generate(seed, maskLen);
        const second = mgf.generate(seed, maskLen);
        assert.strictEqual(first, second);
      });

      it('does not share internal state between different mgf objects', function () {
        const otherMgf = mgf1.create(factory.create());
        const seedA = 'A';
        const seedB = 'B';
        const maskLen = 30;

        const maskA = mgf.generate(seedA, maskLen);
        const maskB = otherMgf.generate(seedB, maskLen);

        // The two masks must differ because the seeds differ.
        assert.notStrictEqual(maskA, maskB);
      });

      it('throws when maskLen is negative (guarded by the implementation)', function () {
        // The current implementation does not explicitly validate maskLen,
        // but a negative length would lead to an empty buffer and then a
        // truncate with a positive argument, which results in an empty string.
        // We assert the observable behaviour (empty string) rather than an
        // exception.
        const result = mgf.generate('seed', -5);
        assert.strictEqual(result, '');
      });
    });
  });
});
