const assert = require('assert');
const forge = require('node-forge');
const aes = require('node-forge/lib/aes');   // the module under test

/**
 * ----------------------------------------------------------------------
 * 1. Exported functions and their signatures
 * ----------------------------------------------------------------------
 *
 *   aes.startEncrypting(key, iv, output, mode) → Cipher
 *   aes.createEncryptionCipher(key, mode) → Cipher
 *   aes.startDecrypting(key, iv, output, mode) → Cipher
 *   aes.createDecryptionCipher(key, mode) → Cipher
 *   aes.Algorithm(name, mode)               → Algorithm instance
 *   aes._expandKey(keyArray, decrypt)        → Array (expanded key schedule)
 *   aes._updateBlock(w, input, output, decrypt) → void (updates `output`)
 *
 * All other helpers (e.g. _createCipher, initialize, registerAlgorithm)
 * are internal and are exercised indirectly through the public API.
 */

/**
 * ----------------------------------------------------------------------
 * 2. Helper utilities for the tests
 * ----------------------------------------------------------------------
 */

// convert a hex string to a Uint8Array (array of bytes)
function hexToBytes(hex) {
  if (hex.length % 2 !== 0) throw new Error('Invalid hex string');
  const out = [];
  for (let i = 0; i < hex.length; i += 2) {
    out.push(parseInt(hex.substr(i, 2), 16));
  }
  return out;
}

// convert a Uint8Array (or regular array of bytes) to a forge ByteBuffer
function bytesToBuffer(bytes) {
  const buf = forge.util.createBuffer();
  bytes.forEach(b => buf.putByte(b));
  return buf;
}

// simple AES‑CBC encrypt/decrypt using the deprecated API – used for
// round‑trip verification.
function encryptCBC(keyBytes, ivBytes, plaintextBytes) {
  const cipher = aes.startEncrypting(keyBytes, ivBytes);
  cipher.update(forge.util.createBuffer(plaintextBytes));
  cipher.finish();
  return cipher.output.getBytes(); // raw bytes string
}
function decryptCBC(keyBytes, ivBytes, ciphertextBytes) {
  const decipher = aes.startDecrypting(keyBytes, ivBytes);
  decipher.update(forge.util.createBuffer(ciphertextBytes));
  decipher.finish();
  return decipher.output.getBytes();
}

/**
 * ----------------------------------------------------------------------
 * 3. Basic functionality tests
 * ----------------------------------------------------------------------
 */
describe('node-forge/lib/aes – exported API', function () {

  // --------------------------------------------------------------
  // 3.1 startEncrypting / startDecrypting (CBC, 128‑bit key)
  // --------------------------------------------------------------
  it('should encrypt and decrypt a block using startEncrypting/startDecrypting (CBC)', function () {
    const key = hexToBytes('000102030405060708090a0b0c0d0e0f');   // 16‑byte key
    const iv  = hexToBytes('0f0e0d0c0b0a09080706050403020100');   // 16‑byte IV
    const plaintext = hexToBytes('00112233445566778899aabbccddeeff');

    const ct = encryptCBC(key, iv, plaintext);
    const pt = decryptCBC(key, iv, ct);
    assert.strictEqual(pt, forge.util.createBuffer(plaintext).getBytes());
  });

  // --------------------------------------------------------------
  // 3.2 createEncryptionCipher / createDecryptionCipher (no start)
  // --------------------------------------------------------------
  it('should create cipher objects without starting them', function () {
    const key = hexToBytes('00112233445566778899aabbccddeeff');
    const enc = aes.createEncryptionCipher(key);
    const dec = aes.createDecryptionCipher(key);
    assert.ok(enc);
    assert.ok(dec);
    // Both objects must expose the same API as a forge cipher
    assert.strictEqual(typeof enc.start, 'function');
    assert.strictEqual(typeof dec.start, 'function');
  });

  // --------------------------------------------------------------
  // 3.3 Algorithm constructor and initialization
  // --------------------------------------------------------------
  it('should construct an Algorithm instance and initialise it with a valid key', function () {
    const alg = new aes.Algorithm('AES-CBC', forge.cipher.modes.cbc);
    assert.strictEqual(alg.name, 'AES-CBC');
    assert.ok(alg.mode);
    // initialise with a 128‑bit key (array of 4 32‑bit words)
    const keyWords = [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff];
    alg.initialize({key: keyWords, decrypt: false});
    // after initialization the internal key schedule must exist
    assert.ok(Array.isArray(alg._w));
    assert.ok(alg._w.length > 0);
  });

  // --------------------------------------------------------------
  // 3.4 _expandKey – encryption vs decryption schedules
  // --------------------------------------------------------------
  it('should expand a key for encryption and decryption and produce schedules of correct length', function () {
    const keyWords = [0x2b7e1516, 0x28aed2a6, 0xabf71588, 0x09cf4f3c]; // AES‑128 test key
    const encSchedule = aes._expandKey(keyWords, false);
    const decSchedule = aes._expandKey(keyWords, true);
    // For AES‑128 the schedule contains Nb*(Nr+1) = 4*(10+1) = 44 words
    assert.strictEqual(encSchedule.length, 44);
    assert.strictEqual(decSchedule.length, 44);
    // Encryption and decryption schedules must differ
    assert.notDeepStrictEqual(encSchedule, decSchedule);
  });

  // --------------------------------------------------------------
  // 3.5 _updateBlock – known test vector
  // --------------------------------------------------------------
  it('should correctly encrypt a single block using _updateBlock (AES‑128, ECB)', function () {
    // Test vector from FIPS‑197 Appendix B
    const keyWords = [0x2b7e1516, 0x28aed2a6, 0xabf71588, 0x09cf4f3c];
    const w = aes._expandKey(keyWords, false); // encryption schedule
    const input = [0x3243f6a8, 0x885a308d, 0x313198a2, 0xe0370734]; // plaintext block
    const output = new Array(4);
    aes._updateBlock(w, input, output, false);
    // Expected ciphertext: 3925841d02dc09fbdc118597196a0b32
    const expectedHex = '3925841d02dc09fbdc118597196a0b32';
    const expected = [
      parseInt(expectedHex.substr(0, 8), 16),
      parseInt(expectedHex.substr(8, 8), 16),
      parseInt(expectedHex.substr(16, 8), 16),
      parseInt(expectedHex.substr(24, 8), 16)
    ];
    assert.deepStrictEqual(output, expected);
  });

  // --------------------------------------------------------------
  // 3.6 _updateBlock – decryption of the same block
  // --------------------------------------------------------------
  it('should correctly decrypt a single block using _updateBlock', function () {
    const keyWords = [0x2b7e1516, 0x28aed2a6, 0xabf71588, 0x09cf4f3c];
    const wDec = aes._expandKey(keyWords, true); // decryption schedule
    // Ciphertext from previous test
    const input = [
      parseInt('3925841d', 16),
      parseInt('02dc09fb', 16),
      parseInt('dc118597', 16),
      parseInt('196a0b32', 16)
    ];
    const output = new Array(4);
    aes._updateBlock(wDec, input, output, true);
    const expected = [0x3243f6a8, 0x885a308d, 0x313198a2, 0xe0370734];
    assert.deepStrictEqual(output, expected);
  });
});

/**
 * ----------------------------------------------------------------------
 * 4. Edge‑case / exception handling tests
 * ----------------------------------------------------------------------
 */
describe('node-forge/lib/aes – edge cases & error handling', function () {

  // --------------------------------------------------------------
  // 4.1 Invalid key length for startEncrypting / startDecrypting
  // --------------------------------------------------------------
  it('should throw when key length is not 16/24/32 bytes (startEncrypting)', function () {
    const badKey = hexToBytes('00112233'); // only 4 bytes
    const iv = hexToBytes('0f0e0d0c0b0a09080706050403020100');
    assert.throws(() => aes.startEncrypting(badKey, iv), /Invalid key parameter/);
  });

  it('should throw when key length is not 16/24/32 bytes (startDecrypting)', function () {
    const badKey = 'short';
    const iv = hexToBytes('0f0e0d0c0b0a09080706050403020100');
    assert.throws(() => aes.startDecrypting(badKey, iv), /Invalid key parameter/);
  });

  // --------------------------------------------------------------
  // 4.2 Invalid IV length (AES‑CBC expects 16‑byte IV)
  // --------------------------------------------------------------
  it('should throw when IV length is incorrect', function () {
    const key = hexToBytes('000102030405060708090a0b0c0d0e0f');
    const shortIv = hexToBytes('00112233'); // 4 bytes only
    assert.throws(() => aes.startEncrypting(key, shortIv), /Invalid IV/);
  });

  // --------------------------------------------------------------
  // 4.3 Algorithm initialization with malformed key type
  // --------------------------------------------------------------
  it('Algorithm.initialize should reject non‑array/non‑buffer key', function () {
    const alg = new aes.Algorithm('AES-CBC', forge.cipher.modes.cbc);
    assert.throws(() => alg.initialize({key: 12345, decrypt: false}), /Invalid key parameter/);
  });

  // --------------------------------------------------------------
  // 4.4 _expandKey with non‑array argument
  // --------------------------------------------------------------
  it('_expandKey should throw if the key argument is not an array of 32‑bit words', function () {
    assert.throws(() => aes._expandKey('not-an-array', false), /Invalid key parameter/);
  });

  // --------------------------------------------------------------
  // 4.5 _updateBlock with mismatched schedule length
  // --------------------------------------------------------------
  it('_updateBlock should throw when the key schedule length is insufficient', function () {
    const shortSchedule = [0x0]; // clearly too short
    const input = [0, 0, 0, 0];
    const output = new Array(4);
    assert.throws(() => aes._updateBlock(shortSchedule, input, output, false), /undefined/);
  });
});

/**
 * ----------------------------------------------------------------------
 * 5. Clean‑up (nothing to clean, but the block is required for Mocha)
 * ----------------------------------------------------------------------
 */
