let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.gcm.prototype.encrypt', function(done) {
    // Prepare deterministic key, IV and plaintext
    const zeroKey = '\x00'.repeat(16); // 128‑bit zero key
    const zeroIv  = '\x00'.repeat(12); // 96‑bit zero IV (standard for GCM)
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // Helper to create a ByteBuffer from a string (utf8)
    const createBuf = (str) => node_forge.util.createBuffer(str, 'utf8');

    // ---------- High‑level encryption (reference) ----------
    const cipherRef = node_forge.cipher.createCipher('AES-GCM', createBuf(zeroKey));
    cipherRef.start({ iv: createBuf(zeroIv), tagLength: 128 });
    cipherRef.update(createBuf(plaintext));
    // finish the encryption to produce the tag
    cipherRef.finish();

    const refCiphertext = cipherRef.output.getBytes(); // ciphertext bytes
    const refTag = cipherRef.mode.tag.getBytes();      // authentication tag

    // ---------- Low‑level encryption using the encrypt prototype ----------
    // Create a fresh cipher instance so internal state matches the reference start
    const cipherLow = node_forge.cipher.createCipher('AES-GCM', createBuf(zeroKey));
    cipherLow.start({ iv: createBuf(zeroIv), tagLength: 128 });

    // Grab the GCM mode object
    const gcmMode = cipherLow.mode;

    // Prepare input and output ByteBuffers
    const inputBuf = createBuf(plaintext);
    const outputBuf = node_forge.util.createBuffer();

    // Call the encrypt method directly (process the whole input and finish)
    const ret = gcmMode.encrypt(inputBuf, outputBuf, true);
    // encrypt should return true according to the implementation
    assert.strictEqual(ret, true, 'encrypt should return true');

    // After encrypt, the output buffer should contain the ciphertext
    const lowCiphertext = outputBuf.getBytes();
    const lowTag = gcmMode.tag.getBytes();

    // Verify that low‑level output matches the high‑level reference
    assert.strictEqual(lowCiphertext, refCiphertext, 'ciphertext should match reference');
    assert.strictEqual(lowTag, refTag, 'authentication tag should match reference');

    done();
  });
});