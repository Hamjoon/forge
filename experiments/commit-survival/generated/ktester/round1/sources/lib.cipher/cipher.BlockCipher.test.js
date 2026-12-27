const assert = require('assert');
const forge = require('node-forge');

describe('cipher.BlockCipher', function () {
  // shared fixtures
  let key;          // binary‑encoded key (16 bytes for AES‑128)
  let iv;           // initialization vector (16 bytes)
  let algorithm;   // algorithm API object (AES‑CBC)
  let blockCipher; // instance under test

  // -------------------------------------------------------------------------
  // Global setup – runs once before all tests
  // -------------------------------------------------------------------------
  before(function () {
    // a simple 16‑byte key and IV (both ASCII for readability)
    key = '0123456789abcdef';
    iv = 'fedcba9876543210';

    // retrieve the registered AES‑CBC algorithm API object
    algorithm = forge.cipher.getAlgorithm('AES-CBC');
    assert.ok(algorithm, 'AES-CBC algorithm should be registered');
  });

  // -------------------------------------------------------------------------
  // Per‑test setup – runs before each `it` block
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // create a fresh BlockCipher instance for encryption
    blockCipher = new forge.cipher.BlockCipher({
      algorithm: algorithm,
      key: key,
      decrypt: false   // encrypt mode
    });
  });

  // -------------------------------------------------------------------------
  // Per‑test teardown – runs after each `it` block
  // -------------------------------------------------------------------------
  afterEach(function () {
    // clear references to help the garbage collector
    blockCipher = null;
  });

  // -------------------------------------------------------------------------
  // Tests
  // -------------------------------------------------------------------------

  it('should initialise with the correct internal state', function () {
    // the constructor should copy the supplied options
    assert.strictEqual(blockCipher.algorithm, algorithm);
    assert.strictEqual(blockCipher.mode.name, 'CBC');
    // AES block size is 16 bytes
    assert.strictEqual(blockCipher.blockSize, 16);
    // encrypt mode (decrypt flag false)
    assert.strictEqual(blockCipher._decrypt, false);
  });

  it('should encrypt and decrypt data correctly using AES‑CBC', function () {
    const plaintext = 'Hello Forge!';

    // ---------- ENCRYPTION ----------
    blockCipher.start({ iv: iv });
    blockCipher.update(forge.util.createBuffer(plaintext));
    const okEnc = blockCipher.finish();
    assert.ok(okEnc, 'Encryption should finish successfully');

    const ciphertext = blockCipher.output.getBytes();
    assert.ok(ciphertext.length > 0, 'Ciphertext should not be empty');

    // ---------- DECRYPTION ----------
    // Use the high‑level helper to obtain a decipher instance
    const decipher = forge.cipher.createDecipher('AES-CBC', key);
    decipher.start({ iv: iv });
    decipher.update(forge.util.createBuffer(ciphertext));
    const okDec = decipher.finish();
    assert.ok(okDec, 'Decryption should finish successfully');

    const decrypted = decipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text must match original plaintext');
  });
});
