let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.mgf.mgf1.create', function(done) {
    // Helper to convert a 32‑bit integer to a 4‑byte big‑endian string
    function i2osp(num) {
      return String.fromCharCode(
        (num >>> 24) & 0xFF,
        (num >>> 16) & 0xFF,
        (num >>> 8) & 0xFF,
        num & 0xFF
      );
    }

    // Compute expected MGF1 output using the definition
    function expectedMgf1(seed, maskLen, md) {
      const hLen = md.digestLength || (md.algorithm === 'sha256' ? 32 : 20);
      let t = '';
      const count = Math.ceil(maskLen / hLen);
      for (let i = 0; i < count; ++i) {
        // clone the digest to avoid mutating the original md object
        const hash = node_forge.md[md.algorithm].create();
        hash.start();
        hash.update(seed);
        hash.update(i2osp(i));
        t += hash.digest().getBytes();
      }
      return t.substr(0, maskLen);
    }

    // -----------------------------------------------------------------
    // Compatibility wrapper for MGF1 – works with both newer and older
    // versions of node‑forge.
    // -----------------------------------------------------------------
    function getMgf(md) {
      // Newer versions expose `forge.mgf.mgf1.create(md)` which returns a
      // function(seed, maskLen). Older versions expose `forge.mgf.mgf1(md,
      // seed, maskLen)` directly.
      if (
        node_forge.mgf &&
        node_forge.mgf.mgf1 &&
        typeof node_forge.mgf.mgf1.create === 'function'
      ) {
        // New API
        return node_forge.mgf.mgf1.create(md);
      } else if (typeof node_forge.mgf.mgf1 === 'function') {
        // Old API – wrap it so we always get a (seed, maskLen) => mask fn
        return function (seed, maskLen) {
          return node_forge.mgf.mgf1(md, seed, maskLen);
        };
      } else {
        throw new Error('Unable to locate MGF1 implementation in node‑forge');
      }
    }

    // Test parameters
    const seed = 'test-seed';

    // SHA‑1
    const mdSha1 = node_forge.md.sha1.create();
    mdSha1.algorithm = 'sha1'; // expose algorithm name for our helper
    const mgf = getMgf(mdSha1);

    // 1. Zero‑length mask
    assert.strictEqual(mgf(seed, 0), '', 'Zero‑length mask should be empty');

    // 2. Mask shorter than a single hash output (SHA‑1 => 20 bytes)
    const maskLenShort = 5;
    const maskShort = mgf(seed, maskLenShort);
    const expectedShort = expectedMgf1(seed, maskLenShort, mdSha1);
    assert.strictEqual(maskShort, expectedShort, 'Short mask does not match expected value');

    // 3. Mask longer than one hash output (requires two iterations)
    const maskLenLong = 25; // > 20, < 40
    const maskLong = mgf(seed, maskLenLong);
    const expectedLong = expectedMgf1(seed, maskLenLong, mdSha1);
    assert.strictEqual(maskLong, expectedLong, 'Long mask does not match expected value');

    // 4. Verify that using a different hash changes the output length (SHA‑256 => 32 bytes)
    const mdSha256 = node_forge.md.sha256.create();
    mdSha256.algorithm = 'sha256';
    const mgf256 = getMgf(mdSha256);
    const mask256 = mgf256(seed, 32);
    assert.strictEqual(mask256.length, 32, 'SHA‑256 based mask should be 32 bytes long');

    done();
  });
});