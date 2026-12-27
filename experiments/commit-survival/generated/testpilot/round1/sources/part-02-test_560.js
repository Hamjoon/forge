let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.mgf.mgf1.create', function(done) {
    // Choose a deterministic seed and mask length
    const seed = 'testseed';
    const maskLen = 30; // bytes

    // Create MGF1 with SHA-1
    const md = node_forge.md.sha1.create();
    const mgf = node_forge.mgf.mgf1.create(md);

    // Compute the expected mask manually according to the MGF1 spec
    const hLen = md.digestLength; // SHA-1 output length = 20 bytes
    const blocks = Math.ceil(maskLen / hLen);
    let expectedBytes = '';

    for (let i = 0; i < blocks; ++i) {
      // C = I2OSP(i, 4)
      const cBuf = new node_forge.util.ByteBuffer();
      cBuf.putInt32(i);
      const c = cBuf.getBytes(); // 4‑byte big‑endian counter

      // Hash(seed || C)
      md.start();
      md.update(seed + c);
      const digest = md.digest().getBytes(); // 20‑byte hash
      expectedBytes += digest;
    }

    // Truncate to the requested mask length
    expectedBytes = expectedBytes.slice(0, maskLen);

    // Use the MGF1 implementation to generate the mask
    const generatedMask = mgf.generate(seed, maskLen);

    // Verify that the generated mask matches the manually computed one
    assert.strictEqual(generatedMask, expectedBytes, 'MGF1 output does not match expected value');

    // Also verify that the length of the generated mask is correct
    assert.strictEqual(generatedMask.length, maskLen, 'Generated mask has incorrect length');

    done();
  });
});