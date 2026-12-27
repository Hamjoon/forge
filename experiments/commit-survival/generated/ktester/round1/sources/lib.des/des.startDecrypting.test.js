const assert = require('assert');
const node_forge = require('node-forge');

describe('des.startDecrypting', function () {
  // shared variables for the whole suite
  let keyBytes, ivBytes, plainText;

  before(function () {
    // a 64‑bit (8‑byte) DES key – any value works for the test
    keyBytes = node_forge.util.createBuffer('01234567', 'utf8'); // 8 bytes
    // 8‑byte IV for CBC mode
    ivBytes = node_forge.util.createBuffer('12345678', 'utf8');
    // sample plaintext (multiple of 8 bytes for simplicity)
    plainText = 'The quick brown fox jumps over the lazy dog.';
    // ensure the plaintext length is a multiple of 8 (DES block size)
    const pad = 8 - (plainText.length % 8);
    plainText += ' '.repeat(pad);
  });

  // Helper to get fresh buffers for each test (forge buffers are mutable)
  function freshKey() {
    // .bytes() returns the underlying data without consuming the original buffer
    return node_forge.util.createBuffer(keyBytes.bytes());
  }
  function freshIv() {
    return node_forge.util.createBuffer(ivBytes.bytes());
  }
  function freshPlain() {
    return node_forge.util.createBuffer(plainText, 'utf8');
  }

  it('should decrypt data encrypted with startEncrypting (CBC mode)', function () {
    // ---- encrypt ---------------------------------------------------------
    const encryptCipher = node_forge.des.startEncrypting(freshKey(), freshIv());
    encryptCipher.update(freshPlain());
    const finishedEnc = encryptCipher.finish();
    assert.strictEqual(finishedEnc, true, 'encryption should finish successfully');

    const encryptedBytes = encryptCipher.output.getBytes();

    // ---- decrypt ---------------------------------------------------------
    const decryptCipher = node_forge.des.startDecrypting(freshKey(), freshIv());
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const finishedDec = decryptCipher.finish();
    assert.strictEqual(finishedDec, true, 'decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();
    // compare the original plaintext (including padding) with the decrypted text
    assert.strictEqual(decrypted, plainText, 'decrypted text must match original plaintext');
  });

  it('should default to ECB mode when iv is null', function () {
    // ECB does not use an IV, so we pass null
    const encryptCipher = node_forge.des.startEncrypting(freshKey(), null);
    encryptCipher.update(freshPlain());
    encryptCipher.finish();

    const encryptedBytes = encryptCipher.output.getBytes();

    const decryptCipher = node_forge.des.startDecrypting(freshKey(), null);
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    decryptCipher.finish();

    const decrypted = decryptCipher.output.getBytes();
    assert.strictEqual(decrypted, plainText, 'ECB decryption must recover original plaintext');
  });

  it('should write output to a provided buffer', function () {
    // Prepare an explicit output buffer for decryption
    const outputBuf = node_forge.util.createBuffer();

    const encryptCipher = node_forge.des.startEncrypting(freshKey(), freshIv());
    encryptCipher.update(freshPlain());
    encryptCipher.finish();
    const encryptedBytes = encryptCipher.output.getBytes();

    // Pass the output buffer as the third argument
    const decryptCipher = node_forge.des.startDecrypting(freshKey(), freshIv(), outputBuf);
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    decryptCipher.finish();

    // The output buffer should now contain the plaintext
    const decrypted = outputBuf.getBytes();
    assert.strictEqual(decrypted, plainText, 'provided output buffer must contain decrypted data');
  });
});
