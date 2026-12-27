let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

// Load the KEM module explicitly – some builds of node‑forge don’t
// automatically include it in the main export.
require('node-forge/lib/kem');

describe('test node_forge', function () {
  it('test node-forge.kem.kdf1', function (done) {
    // Create a SHA‑256 message digest instance
    const md = forge.md.sha256.create();

    // Build the KDF1 object (default digest length = md.digestLength)
    const kdf = forge.kem.kdf1(md);

    // Seed to be used for key derivation
    const seed = 'test';

    // Helper to compute the expected KDF1 output manually:
    // KDF1(seed, len) = Hash(seed || I2OSP(counter,4)) for counter = 0..ceil(len/digestLen)-1
    function manualKdf1(seedStr, outLen) {
      const digestLen = md.digestLength;
      const blocks = Math.ceil(outLen / digestLen);
      let result = '';
      for (let i = 0; i < blocks; ++i) {
        const counterBytes = String.fromCharCode(
          (i >>> 24) & 0xFF,
          (i >>> 16) & 0xFF,
          (i >>> 8) & 0xFF,
          i & 0xFF
        );
        const m = forge.md.sha256.create();
        m.update(seedStr);
        m.update(counterBytes);
        result += m.digest().getBytes();
      }
      return result.slice(0, outLen);
    }

    // Full‑length test (32 bytes for SHA‑256)
    const expectedFull = manualKdf1(seed, 32);
    const actualFull = kdf.generate(seed, 32);
    assert.strictEqual(
      actualFull,
      expectedFull,
      'Full‑length KDF1 output should match manual computation'
    );

    // Truncated test (16 bytes)
    const expectedHalf = expectedFull.slice(0, 16);
    const actualHalf = kdf.generate(seed, 16);
    assert.strictEqual(
      actualHalf,
      expectedHalf,
      'Truncated KDF1 output should match first half of full output'
    );

    done();
  });
});