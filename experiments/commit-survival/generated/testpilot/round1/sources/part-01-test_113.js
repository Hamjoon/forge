// test-node_forge-aes-gcm.js
let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge AES‑GCM', function () {
  // Helper that mirrors the low‑level API the original test expected
  function encryptGCM(key, iv, plaintext, additionalData, tagLength) {
    // Create a cipher instance for AES‑GCM
    const cipher = forge.cipher.createCipher('AES-GCM', key);
    // Initialise it – tagLength is expressed in **bits**
    cipher.start({
      iv: iv,
      additionalData: additionalData,
      tagLength: tagLength
    });
    // Feed the plaintext (as a Forge buffer)
    cipher.update(forge.util.createBuffer(plaintext));
    // Finalise the encryption
    cipher.finish();

    // Return the ciphertext and the authentication tag as raw byte strings
    return {
      output: cipher.output.getBytes(),
      tag: cipher.mode.tag.getBytes()
    };
  }

  function decryptGCM(key, iv, ciphertext, tag, additionalData) {
    // Create a decipher instance for AES‑GCM
    const decipher = forge.cipher.createDecipher('AES-GCM', key);
    // Initialise it – the tag is supplied as a raw byte string
    decipher.start({
      iv: iv,
      additionalData: additionalData,
      tag: tag
    });
    // Feed the ciphertext
    decipher.update(forge.util.createBuffer(ciphertext));
    // Verify the authentication tag
    const success = decipher.finish();
    if (!success) {
      throw new Error('Decryption failed – authentication tag mismatch');
    }
    // Return the recovered plaintext as a raw string
    return decipher.output.getBytes();
  }

  it('encrypts and decrypts with AES‑GCM correctly', function (done) {
    // Prepare test data
    const key = forge.random.getBytesSync(16); // 128‑bit key
    const iv = forge.random.getBytesSync(12);  // 96‑bit IV (recommended)
    const plaintext = 'The quick brown fox jumps over the lazy dog';
    const additionalData = 'header-data';
    const tagLength = 128; // bits

    // Encrypt using the helper (which uses the low‑level Forge API)
    const enc = encryptGCM(key, iv, plaintext, additionalData, tagLength);
    assert.ok(enc, 'Encryption result should be an object');
    assert.ok(enc.output, 'Encryption result should contain output');
    assert.ok(enc.tag, 'Encryption result should contain authentication tag');

    // Decrypt and verify the plaintext matches
    const dec = decryptGCM(key, iv, enc.output, enc.tag, additionalData);
    assert.strictEqual(dec, plaintext, 'Decrypted text should match the original plaintext');

    done();
  });
});