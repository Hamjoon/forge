const assert = require('assert');
const forge = require('node-forge');

describe('des.createEncryptionCipher', function () {
  // shared variables for the suite
  let key; // 8‑byte key (64‑bit)
  let iv;  // 8‑byte initialization vector
  let plaintext; // data to encrypt

  before(function () {
    // Create deterministic key, iv and plaintext using forge's util functions
    key = forge.util.createBuffer('01234567', 'raw'); // 8‑byte key
    iv = forge.util.createBuffer('12345678', 'raw'); // 8‑byte iv
    plaintext = forge.util.createBuffer(
      'The quick brown fox jumps over the lazy dog',
      'raw'
    );
  });

  after(function () {
    // Clean up references
    key = null;
    iv = null;
    plaintext = null;
  });

  it('should create a cipher object that can encrypt data (default mode CBC)', function () {
    // createEncryptionCipher defaults to CBC because the underlying implementation uses CBC when mode is undefined
    const encryptCipher = forge.des.createEncryptionCipher(key);
    // start the cipher with the IV (CBC mode requires an IV)
    encryptCipher.start(iv);
    // encrypt the plaintext
    encryptCipher.update(plaintext);
    encryptCipher.finish();

    // the output should be a ByteBuffer with non‑empty data
    const encrypted = encryptCipher.output;
    assert(
      encrypted && encrypted.length() > 0,
      'Encrypted output should not be empty'
    );
  });

  it('should encrypt and then decrypt back to the original plaintext (CBC mode)', function () {
    // --- Encryption ---
    const encryptCipher = forge.des.createEncryptionCipher(key);
    encryptCipher.start(iv);
    encryptCipher.update(plaintext);
    encryptCipher.finish();
    const encryptedBytes = encryptCipher.output.getBytes();

    // --- Decryption ---
    const decryptCipher = forge.des.createDecryptionCipher(key);
    decryptCipher.start(iv);
    decryptCipher.update(forge.util.createBuffer(encryptedBytes, 'raw'));
    decryptCipher.finish();
    const decryptedBytes = decryptCipher.output.getBytes();

    // Verify that decrypted data matches the original plaintext
    assert.strictEqual(
      decryptedBytes,
      plaintext.getBytes(),
      'Decrypted data should equal original plaintext'
    );
  });

  it('should honour an explicit mode argument (e.g., ECB)', function () {
    // ECB does not use an IV; pass null (or undefined) when starting
    const encryptCipher = forge.des.createEncryptionCipher(key, 'ECB');
    encryptCipher.start(null);
    encryptCipher.update(plaintext);
    encryptCipher.finish();

    const encryptedBytes = encryptCipher.output.getBytes();

    // Decrypt using matching ECB mode
    const decryptCipher = forge.des.createDecryptionCipher(key, 'ECB');
    decryptCipher.start(null);
    decryptCipher.update(forge.util.createBuffer(encryptedBytes, 'raw'));
    decryptCipher.finish();

    const decryptedBytes = decryptCipher.output.getBytes();
    assert.strictEqual(
      decryptedBytes,
      plaintext.getBytes(),
      'ECB mode decryption should recover original plaintext'
    );
  });
});
