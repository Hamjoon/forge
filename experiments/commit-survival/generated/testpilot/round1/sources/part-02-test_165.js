let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.cipher.modes.gcm.prototype.afterFinish', function (done) {
    // Alias for convenience
    const forge = node_forge;

    // Test vectors (simple, deterministic)
    const key = forge.util.createBuffer('00112233445566778899aabbccddeeff', 'hex');
    const iv = forge.util.createBuffer('aabbccddeeff001122334455', 'hex');
    const plaintext = 'Hello World!';
    const additionalData = 'Additional Data';
    const tagLength = 128; // bits

    // -----------------------------------------------------------------
    // 1️⃣ Reference encryption using the high‑level API (AES‑GCM)
    // -----------------------------------------------------------------
    const refCipher = forge.cipher.createCipher('AES-GCM', key);
    refCipher.start({
      iv: iv,
      additionalData: additionalData,
      tagLength: tagLength,
    });
    refCipher.update(forge.util.createBuffer(plaintext));
    const ok = refCipher.finish();
    assert.ok(ok, 'Cipher finish should succeed');

    // Expected ciphertext + tag (concatenated)
    const expectedCiphertext = refCipher.output.getBytes();
    const expectedTag = refCipher.mode.tag.getBytes(); // tag is a buffer
    const expectedCombined = expectedCiphertext + expectedTag;

    // -----------------------------------------------------------------
    // 2️⃣ Direct use of the GCM mode via the low‑level `mode` object
    // -----------------------------------------------------------------
    // Create a *new* high‑level cipher so we can get a fresh mode instance.
    const lowLevelCipher = forge.cipher.createCipher('AES-GCM', key);
    lowLevelCipher.start({
      iv: iv,
      additionalData: additionalData,
      tagLength: tagLength,
    });
    // Feed the plaintext – this populates the internal GCM state.
    lowLevelCipher.update(forge.util.createBuffer(plaintext));

    // Prepare an output buffer for afterFinish.
    const out = forge.util.createBuffer();

    // Call afterFinish on the mode object directly.
    // The mode already knows the tag length from `start`, but we pass it
    // again for completeness (mirrors the internal call from `finish`).
    lowLevelCipher.mode.afterFinish(out, { tagLength: tagLength });

    // -----------------------------------------------------------------
    // 3️⃣ Verify that the low‑level output matches the high‑level output
    // -----------------------------------------------------------------
    const actualCombined = out.getBytes();
    assert.strictEqual(
      actualCombined,
      expectedCombined,
      'afterFinish should produce identical ciphertext+tag as the high‑level API'
    );

    done();
  });
});