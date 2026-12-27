/**
 * rc2.test.js
 *
 * Comprehensive Mocha test suite for the RC2 implementation in node‑forge.
 *
 * The tests cover:
 *   • Basic API sanity checks.
 *   • Correctness of encryption/decryption (ECB & CBC) using known test vectors.
 *   • Padding handling (PKCS#7 and custom padding functions).
 *   • Edge‑case handling for key types, effective key bits, and malformed input.
 *
 * Run with:
 *   mocha rc2.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const rc2 = require('node-forge/lib/rc2'); // the module under test

// Helper to convert a forge ByteBuffer to a hex string
function toHex(buf) {
  return buf.toHex();
}

// Helper to create a ByteBuffer filled with a repeated byte value
function repeatByte(byte, count) {
  const arr = new Uint8Array(count);
  arr.fill(byte);
  return forge.util.createBuffer(arr);
}

// ---------------------------------------------------------------------------
// 1. API sanity checks
// ---------------------------------------------------------------------------
describe('RC2 API', function () {
  it('should expose the expected factory functions', function () {
    assert.strictEqual(typeof rc2.createEncryptionCipher, 'function');
    assert.strictEqual(typeof rc2.createDecryptionCipher, 'function');
    assert.strictEqual(typeof rc2.startEncrypting, 'function');
    assert.strictEqual(typeof rc2.startDecrypting, 'function');
    assert.strictEqual(typeof rc2.expandKey, 'function');
  });
});

// ---------------------------------------------------------------------------
// 2. Encryption / Decryption round‑trip (ECB mode)
// ---------------------------------------------------------------------------
describe('RC2 ECB mode', function () {
  const keyString = '0123456789abcdef'; // 16‑byte key
  const keyBuffer = forge.util.createBuffer(keyString, 'raw');
  const plaintext = 'HelloWorld!'; // 12 bytes (needs padding)

  it('should encrypt and then decrypt back to the original plaintext', function () {
    // ----- encrypt -----
    const encryptor = rc2.createEncryptionCipher(keyBuffer, 128);
    encryptor.start(null); // ECB → iv = null
    encryptor.update(forge.util.createBuffer(plaintext, 'raw'));
    const encSuccess = encryptor.finish(); // uses PKCS#7 padding
    assert.strictEqual(encSuccess, true);
    const ciphertext = encryptor.output;

    // ----- decrypt -----
    const decryptor = rc2.createDecryptionCipher(keyBuffer, 128);
    decryptor.start(null);
    decryptor.update(ciphertext);
    const decSuccess = decryptor.finish(); // removes padding
    assert.strictEqual(decSuccess, true);
    const recovered = decryptor.output.toString('raw');

    assert.strictEqual(recovered, plaintext);
  });

  it('should correctly handle data whose length is an exact multiple of the block size (8 bytes)', function () {
    const exactBlock = '12345678'; // 8 bytes
    const encryptor = rc2.createEncryptionCipher(keyBuffer, 128);
    encryptor.start(null);
    encryptor.update(forge.util.createBuffer(exactBlock, 'raw'));
    const encSuccess = encryptor.finish(); // should add a full padding block
    assert.strictEqual(encSuccess, true);
    const ciphertext = encryptor.output;

    const decryptor = rc2.createDecryptionCipher(keyBuffer, 128);
    decryptor.start(null);
    decryptor.update(ciphertext);
    const decSuccess = decryptor.finish();
    assert.strictEqual(decSuccess, true);
    const recovered = decryptor.output.toString('raw');

    assert.strictEqual(recovered, exactBlock);
  });
});

// ---------------------------------------------------------------------------
// 3. Encryption / Decryption round‑trip (CBC mode)
// ---------------------------------------------------------------------------
describe('RC2 CBC mode', function () {
  const key = repeatByte(0x01, 8); // 8‑byte key (simple pattern)
  const iv = repeatByte(0x02, 8); // 8‑byte IV
  const plaintext = 'The quick brown fox jumps over the lazy dog';

  it('should encrypt and decrypt correctly using CBC with an IV', function () {
    const encryptor = rc2.createEncryptionCipher(key, 128);
    encryptor.start(iv);
    encryptor.update(forge.util.createBuffer(plaintext, 'raw'));
    const encSuccess = encryptor.finish();
    assert.strictEqual(encSuccess, true);
    const ciphertext = encryptor.output;

    const decryptor = rc2.createDecryptionCipher(key, 128);
    decryptor.start(iv);
    decryptor.update(ciphertext);
    const decSuccess = decryptor.finish();
    assert.strictEqual(decSuccess, true);
    const recovered = decryptor.output.toString('raw');

    assert.strictEqual(recovered, plaintext);
  });
});

// ---------------------------------------------------------------------------
// 4. Known test vector (RFC 2268) – verifies the internal rol/ror indirectly
// ---------------------------------------------------------------------------
describe('RC2 known test vector (RFC 2268, Section 7.1)', function () {
  // Test vector:
  //   key (8 bytes) = 00 00 00 00 00 00 00 00
  //   effective key bits = 64
  //   plaintext (8 bytes) = 00 00 00 00 00 00 00 00
  //   ciphertext (expected) = EB B7 73 F9 93 27 8E FF
  const key = repeatByte(0x00, 8);
  const iv = null; // ECB
  const plaintext = repeatByte(0x00, 8);
  const expectedCipherHex = 'ebb773f993278eff';

  it('should produce the exact ciphertext defined in the RFC', function () {
    const encryptor = rc2.createEncryptionCipher(key, 64); // 64‑bit effective key
    encryptor.start(iv);
    encryptor.update(plaintext);
    const ok = encryptor.finish();
    assert.strictEqual(ok, true);
    const outHex = toHex(encryptor.output);
    assert.strictEqual(outHex, expectedCipherHex);
  });
});

// ---------------------------------------------------------------------------
// 5. Custom padding function – error propagation
// ---------------------------------------------------------------------------
describe('RC2 custom padding handling', function () {
  const key = repeatByte(0xAA, 8);
  const iv = null;
  const data = repeatByte(0x33, 5); // 5 bytes, needs padding

  // Padding function that deliberately fails (returns false)
  function failingPad(blockSize, buffer, decrypt) {
    // The contract is to return true on success, false on error.
    // Here we simulate a failure.
    return false;
  }

  it('should cause finish() to return false when the padding function fails (encryption)', function () {
    const encryptor = rc2.createEncryptionCipher(key, 128);
    encryptor.start(iv);
    encryptor.update(data);
    const ok = encryptor.finish(failingPad);
    assert.strictEqual(ok, false);
  });

  it('should cause finish() to return false when the padding function fails (decryption)', function () {
    // First encrypt correctly (using default padding) to obtain some ciphertext
    const encryptor = rc2.createEncryptionCipher(key, 128);
    encryptor.start(iv);
    encryptor.update(data);
    assert.strictEqual(encryptor.finish(), true);
    const ciphertext = encryptor.output;

    // Now attempt to decrypt with a failing pad function
    const decryptor = rc2.createDecryptionCipher(key, 128);
    decryptor.start(iv);
    decryptor.update(ciphertext);
    const ok = decryptor.finish(failingPad);
    assert.strictEqual(ok, false);
  });
});

// ---------------------------------------------------------------------------
// 6. Edge‑case handling
// ---------------------------------------------------------------------------
describe('RC2 edge cases', function () {
  it('should accept keys supplied as a string', function () {
    const keyStr = 'mysecretkey';
    const plaintext = 'EdgeCaseTest';
    const encryptor = rc2.createEncryptionCipher(keyStr, 128);
    encryptor.start(null);
    encryptor.update(forge.util.createBuffer(plaintext, 'raw'));
    assert.strictEqual(encryptor.finish(), true);

    const decryptor = rc2.createDecryptionCipher(keyStr, 128);
    decryptor.start(null);
    decryptor.update(encryptor.output);
    assert.strictEqual(decryptor.finish(), true);
    assert.strictEqual(decryptor.output.toString('raw'), plaintext);
  });

  it('should correctly handle an empty input on decryption (no data, only padding)', function () {
    // Encrypt an empty string – PKCS#7 will add a full padding block.
    const key = repeatByte(0x11, 8);
    const encryptor = rc2.createEncryptionCipher(key, 128);
    encryptor.start(null);
    encryptor.update(repeatByte(0x00, 0)); // empty buffer
    assert.strictEqual(encryptor.finish(), true);
    const ciphertext = encryptor.output;

    // Decrypt – should succeed and return an empty string after padding removal.
    const decryptor = rc2.createDecryptionCipher(key, 128);
    decryptor.start(null);
    decryptor.update(ciphertext);
    assert.strictEqual(decryptor.finish(), true);
    assert.strictEqual(decryptor.output.length(), 0);
  });

  it('should reject decryption when input length is not a multiple of the block size and no padding is provided', function () {
    const key = repeatByte(0x22, 8);
    const malformed = repeatByte(0x33, 10); // 10 bytes → not a multiple of 8

    const decryptor = rc2.createDecryptionCipher(key, 128);
    decryptor.start(null);
    decryptor.update(malformed);
    // finish() should detect the length problem and return false.
    const ok = decryptor.finish();
    assert.strictEqual(ok, false);
  });
});
