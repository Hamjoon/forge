const assert = require('assert');
const forge = require('node-forge');
const mgf = require('node-forge/lib/mgf');

describe('mgf.mgf1', function () {
  /**
   * Helper that implements the MGF1 algorithm manually using the supplied
   * message‑digest object. This is used as an oracle to verify the implementation
   * shipped with node‑forge.
   *
   * @param {string} seed   Binary string used as the seed.
   * @param {number} maskLen Desired length of the mask (in bytes).
   * @param {object} md     A forge message‑digest object (e.g. forge.md.sha1.create()).
   * @returns {string}      Binary string containing the mask.
   */
  function manualMgf1(seed, maskLen, md) {
    const hLen = md.digestLength;
    let T = '';
    let counter = 0;

    while (T.length < maskLen) {
      // I2OSP(counter, 4) – 4‑byte big‑endian representation
      const c = String.fromCharCode(
        (counter >>> 24) & 0xff,
        (counter >>> 16) & 0xff,
        (counter >>> 8) & 0xff,
        counter & 0xff
      );

      md.start();
      md.update(seed + c);
      T += md.digest().getBytes();
      counter += 1;
    }

    return T.slice(0, maskLen);
  }

  it('returns a mask of the requested length', function () {
    const seed = 'test-seed';
    const maskLen = 32; // 32 bytes
    const md = forge.md.sha1.create();

    const mask = mgf.mgf1(seed, maskLen, md);
    assert.strictEqual(typeof mask, 'string');
    assert.strictEqual(mask.length, maskLen);
  });

  it('produces the same output as a reference implementation (SHA‑1)', function () {
    const seed = 'example';
    const maskLen = 45; // an arbitrary length not a multiple of hash size
    const md = forge.md.sha1.create();

    const expected = manualMgf1(seed, maskLen, md);
    const actual = mgf.mgf1(seed, maskLen, md);
    assert.strictEqual(actual, expected);
  });

  it('produces the same output as a reference implementation (SHA‑256)', function () {
    const seed = 'another‑seed';
    const maskLen = 64;
    const md = forge.md.sha256.create();

    const expected = manualMgf1(seed, maskLen, md);
    const actual = mgf.mgf1(seed, maskLen, md);
    assert.strictEqual(actual, expected);
  });

  it('returns an empty string when mask length is zero', function () {
    const seed = 'non‑empty';
    const md = forge.md.sha1.create();

    const mask = mgf.mgf1(seed, 0, md);
    assert.strictEqual(mask, '');
  });

  it('throws when mask length is negative', function () {
    const seed = 'seed';
    const md = forge.md.sha1.create();

    assert.throws(() => {
      mgf.mgf1(seed, -5, md);
    }, /maskLen/);
  });

  it('throws when mask length is not an integer', function () {
    const seed = 'seed';
    const md = forge.md.sha1.create();

    assert.throws(() => {
      mgf.mgf1(seed, 10.5, md);
    }, /maskLen/);
  });

  it('produces deterministic output for the same inputs', function () {
    const seed = 'deterministic';
    const maskLen = 20;
    const md = forge.md.sha1.create();

    const first = mgf.mgf1(seed, maskLen, md);
    const second = mgf.mgf1(seed, maskLen, md);
    assert.strictEqual(first, second);
  });

  it('handles non‑ASCII characters in the seed correctly', function () {
    const seed = 'µñïçø∂é'; // contains multi‑byte Unicode characters
    const maskLen = 30;
    const md = forge.md.sha256.create();

    const expected = manualMgf1(seed, maskLen, md);
    const actual = mgf.mgf1(seed, maskLen, md);
    assert.strictEqual(actual, expected);
  });
});
