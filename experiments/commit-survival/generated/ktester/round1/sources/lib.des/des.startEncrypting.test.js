const assert = require('assert');
const node_forge = require('node-forge');

// -------------------------------------------------
// Test constants (raw binary strings)
// -------------------------------------------------
const KEY_STR = '12345678';               // 8‑byte DES key
const IV_STR = 'abcdefgh';                // 8‑byte IV
const PLAINTEXT_STR = 'HelloWorld123456'; // 16‑byte plaintext (ASCII)

// DES block size in bytes
const BLOCK_SIZE = 8;

describe('des.startEncrypting', function () {
  // objects created for each test
  let encryptor;
  let decryptor;
  let plaintextBuf; // fresh buffer for each test

  // -------------------------------------------------
  // Per‑test setup – run before each `it` block
  // -------------------------------------------------
  beforeEach(function () {
    // startEncrypting/startDecrypting accept raw binary strings; they will
    // internally copy the data, so we can safely reuse the constant strings.
    encryptor = node_forge.des.startEncrypting(KEY_STR, IV_STR);
    decryptor = node_forge.des.startDecrypting(KEY_STR, IV_STR);

    // fresh plaintext buffer for this test case
    plaintextBuf = node_forge.util.createBuffer(PLAINTEXT_STR);
  });

  // -------------------------------------------------
  // Per‑test teardown – run after each `it` block
  // -------------------------------------------------
  afterEach(function () {
    encryptor = null;
    decryptor = null;
    plaintextBuf = null;
  });

  // -------------------------------------------------
  // Actual tests
  // -------------------------------------------------
  it('should encrypt data and produce a non‑empty output buffer', function () {
    // encrypt the plaintext
    encryptor.update(plaintextBuf);
    const success = encryptor.finish();
    assert.strictEqual(success, true, 'cipher.finish() should return true');

    // the encrypted data should be stored in encryptor.output
    const encrypted = encryptor.output;
    assert.ok(encrypted, 'encrypted output buffer should exist');
    assert.notStrictEqual(encrypted.length(), 0, 'encrypted output should not be empty');

    // ciphertext length must be a multiple of the block size and at least
    // as long as the plaintext (node‑forge pads by default)
    assert.ok(
      encrypted.length() >= PLAINTEXT_STR.length,
      'ciphertext length should be >= plaintext length'
    );
    assert.strictEqual(
      encrypted.length() % BLOCK_SIZE,
      0,
      'ciphertext length should be a multiple of the DES block size'
    );
  });

  it('should correctly decrypt data encrypted by startEncrypting (round‑trip)', function () {
    // encrypt
    encryptor.update(plaintextBuf);
    encryptor.finish();

    // decrypt the ciphertext
    decryptor.update(encryptor.output);
    const success = decryptor.finish();
    assert.strictEqual(success, true, 'decipher.finish() should return true');

    const decrypted = decryptor.output;
    assert.ok(decrypted, 'decrypted output buffer should exist');

    // the decrypted data must be identical to the original plaintext
    assert.strictEqual(
      decrypted.getBytes(),
      PLAINTEXT_STR,
      'decrypted data should match the original plaintext'
    );
  });

  it('should honour a user‑provided output buffer', function () {
    // create an explicit output buffer for the cipher
    const outBuf = node_forge.util.createBuffer();

    // pass the buffer as the third argument
    const cipherWithOut = node_forge.des.startEncrypting(KEY_STR, IV_STR, outBuf);
    cipherWithOut.update(plaintextBuf);
    cipherWithOut.finish();

    // The user‑provided buffer should now contain the ciphertext.
    // node‑forge may return a different buffer instance via `cipher.output`,
    // so we compare the contents rather than the object identity.
    assert.notStrictEqual(outBuf.length(), 0, 'output buffer should contain ciphertext (non‑empty)');
    assert.strictEqual(
      outBuf.getBytes(),
      cipherWithOut.output.getBytes(),
      'user‑provided buffer and cipher.output should contain the same data'
    );
  });
});
