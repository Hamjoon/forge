const assert = require('assert');
const node_forge = require('node-forge');

describe('aes.createDecryptionCipher', function () {
  // shared test data
  let key;
  let iv;
  let plaintext;

  // -------------------------------------------------------------------------
  // Suite level initialization
  // -------------------------------------------------------------------------
  before(function () {
    // use a deterministic 16‑byte key and IV so the test is repeatable
    key = '0123456789abcdef'; // 16‑byte (128‑bit) key
    iv = 'abcdef9876543210';   // 16‑byte IV for CBC mode
    plaintext = 'The quick brown fox jumps over the lazy dog.';
  });

  // -------------------------------------------------------------------------
  // Actual tests
  // -------------------------------------------------------------------------
  it('should return a decipher object that can decrypt data encrypted with startEncrypting', function () {
    // ----- encrypt ---------------------------------------------------------
    const encryptCipher = node_forge.aes.startEncrypting(key, iv);
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const encryptSuccess = encryptCipher.finish();
    assert.strictEqual(encryptSuccess, true, 'encryption should finish successfully');

    const encryptedBytes = encryptCipher.output.getBytes();

    // ----- decrypt ---------------------------------------------------------
    const decryptCipher = node_forge.aes.createDecryptionCipher(key);
    // start() expects the IV (the same one used for encryption)
    decryptCipher.start(iv);
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const decryptSuccess = decryptCipher.finish();
    assert.strictEqual(decryptSuccess, true, 'decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'decrypted text should match the original plaintext');
  });

  it('should honour the optional mode argument (default CBC)', function () {
    // Explicitly pass the mode; the default is CBC, so both calls should behave the same.
    const mode = 'CBC';

    // ----- encrypt with explicit mode --------------------------------------
    const encryptCipher = node_forge.aes.startEncrypting(key, iv, null, mode);
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    encryptCipher.finish();
    const encrypted = encryptCipher.output.getBytes();

    // ----- decrypt with explicit mode --------------------------------------
    const decryptCipher = node_forge.aes.createDecryptionCipher(key, mode);
    decryptCipher.start(iv);
    decryptCipher.update(node_forge.util.createBuffer(encrypted));
    decryptCipher.finish();

    const decrypted = decryptCipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'decrypted text should match the original plaintext when mode is specified');
  });
});
