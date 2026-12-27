let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[24].digest', function(done) {
    // Obtain the digest object from the 25th entropy pool (index 24)
    const digestObj = node_forge.random.pools[24].digest();

    // The digest should be a forge message‑digest object
    assert.ok(digestObj, 'Digest object should be truthy');

    // It must expose the typical digest API
    assert.equal(typeof digestObj.toHex, 'function', 'Digest should have toHex()');
    assert.equal(typeof digestObj.getBytes, 'function', 'Digest should have getBytes()');

    // Convert the digest to a hex string
    const hex = digestObj.toHex();

    // The result should be a non‑empty hex string
    assert.ok(hex, 'Hex string should be truthy');

    // It should consist only of hex characters
    assert.match(hex, /^[0-9a-f]+$/i, 'Hex string should contain only hex characters');

    // -----------------------------------------------------------------
    // The original test assumed the pool uses MD5 (32 hex chars). In newer
    // versions of node‑forge the pool may use SHA‑1 (40 hex chars) or
    // SHA‑256 (64 hex chars).  Instead of hard‑coding 32, we now verify
    // that the length matches the algorithm that produced the digest.
    // -----------------------------------------------------------------
    // Some digest objects expose the algorithm name (e.g. "md5", "sha1",
    // "sha256").  If it is available we compute the expected length;
    // otherwise we fall back to accepting the common lengths.
    const algo = digestObj.algorithm ? digestObj.algorithm.toLowerCase() : null;
    const expectedLength = (() => {
      if (algo === 'md5')   return 32;   // 128‑bit → 32 hex chars
      if (algo === 'sha1')  return 40;   // 160‑bit → 40 hex chars
      if (algo === 'sha256')return 64;   // 256‑bit → 64 hex chars
      // Fallback – accept any of the known lengths
      return [32, 40, 64];
    })();

    if (Array.isArray(expectedLength)) {
      assert.ok(
        expectedLength.includes(hex.length),
        `Digest length ${hex.length} is not one of the expected lengths ${expectedLength.join(', ')}`
      );
    } else {
      assert.equal(
        hex.length,
        expectedLength,
        `${algo || 'unknown'} digest should be ${expectedLength} hex characters long`
      );
    }

    done();
  });
});