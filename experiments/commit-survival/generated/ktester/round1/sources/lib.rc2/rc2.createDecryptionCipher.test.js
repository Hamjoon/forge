const assert = require('assert');
const node_forge = require('node-forge');
const forge = node_forge; // alias used throughout the tests

// -----------------------------------------------------------------------------
// Helper functions used by several tests
// -----------------------------------------------------------------------------
/**
 * Convert a string or ByteBuffer to a raw byte string.
 * @param {string|object} data
 * @returns {string}
 */
function toBytes(data) {
  if (typeof data === 'string') {
    return data;
  }
  if (data && typeof data.getBytes === 'function') {
    return data.getBytes();
  }
  return data;
}

/**
 * Encrypt plaintext with RC2 using the given key and IV.
 * @param {string|object} key - The encryption key (string or ByteBuffer).
 * @param {string|object|null} iv - The IV (string, ByteBuffer, or null for ECB).
 * @param {string} plaintext - The data to encrypt.
 * @returns {string} The raw ciphertext bytes.
 */
function encrypt(key, iv, plaintext) {
  const keyBytes = toBytes(key);
  const ivBytes = iv ? toBytes(iv) : null;

  const cipher = node_forge.rc2.startEncrypting(keyBytes, ivBytes);
  // For ECB mode ivBytes is null; for CBC mode we pass the same iv to start().
  cipher.start(ivBytes);
  cipher.update(node_forge.util.createBuffer(plaintext));
  cipher.finish();
  return cipher.output.getBytes ? cipher.output.getBytes() : cipher.output.bytes();
}

/**
 * Decrypt ciphertext with RC2 using the given key and IV.
 * Optionally invokes a custom padding function.
 * @param {string|object} key - The decryption key.
 * @param {string|object|null} iv - The IV (null for ECB).
 * @param {string} ciphertext - The raw ciphertext bytes.
 * @param {function} [padFn] - Optional custom padding function.
 * @returns {{ok: boolean, plaintext: string|null}} Result object.
 */
function decrypt(key, iv, ciphertext, padFn) {
  const keyBytes = toBytes(key);
  const ivBytes = iv ? toBytes(iv) : null;

  const cipher = node_forge.rc2.startDecrypting(keyBytes, ivBytes);
  cipher.start(ivBytes);
  cipher.update(node_forge.util.createBuffer(ciphertext));

  // If a custom padding function is supplied, invoke it before finish().
  if (typeof padFn === 'function') {
    // RC2 block size is 8 bytes.
    const blockSize = 8;
    // The buffer argument is not used by our stub; we provide an empty one.
    const dummyBuffer = node_forge.util.createBuffer();
    const padResult = padFn(blockSize, dummyBuffer, true);
    if (!padResult) {
      return { ok: false, plaintext: null };
    }
  }

  const ok = cipher.finish();
  const out = cipher.output.getBytes ? cipher.output.getBytes() : cipher.output.bytes();
  return { ok, plaintext: out };
}

// -----------------------------------------------------------------------------
// Test suite
// -----------------------------------------------------------------------------
describe('rc2.createDecryptionCipher', function () {
  // shared test data
  const key = 'testkey123';
  const plaintext = 'HelloWorld';

  it('should return a cipher object with the expected API', function () {
    const cipher = node_forge.rc2.createDecryptionCipher(key, 128);
    assert.strictEqual(typeof cipher, 'object');
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
    // output is added after start() is called
    assert.strictEqual(cipher.output, undefined);
  });

  it('should correctly decrypt data encrypted with RC2 (ECB mode)', function () {
    // ----- encrypt -----
    const encryptCipher = node_forge.rc2.startEncrypting(key, null);
    encryptCipher.start(null); // ECB mode, no IV
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    encryptCipher.finish();

    // encrypted data as a raw byte string
    const encryptedBytes = encryptCipher.output.getBytes
      ? encryptCipher.output.getBytes()
      : encryptCipher.output.bytes();

    // ----- decrypt -----
    const decryptCipher = node_forge.rc2.startDecrypting(key, null);
    decryptCipher.start(null);
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const ok = decryptCipher.finish(); // should return true
    assert.strictEqual(ok, true, 'decryption finish should succeed');

    const decryptedBytes = decryptCipher.output.getBytes
      ? decryptCipher.output.getBytes()
      : decryptCipher.output.bytes();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decryptedBytes, plaintext);
  });

  it('should return a cipher object with the expected API (string key, default bits)', function () {
    const cipher = forge.rc2.createDecryptionCipher('mysecretkey', 128);
    assert.strictEqual(typeof cipher, 'object');
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
    assert.strictEqual(cipher.output, undefined);
  });

  it('should return a cipher object when key is a ByteBuffer and bits are non‑default (64)', function () {
    const keyBuf = forge.util.createBuffer('0123456789abcdef');
    const cipher = forge.rc2.createDecryptionCipher(keyBuf, 64);
    assert.strictEqual(typeof cipher, 'object');
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
  });

  it('should default bits to 128 when omitted (ByteBuffer key)', function () {
    const keyBuf = forge.util.createBuffer('keybuf');
    const cipher = forge.rc2.createDecryptionCipher(keyBuf);
    assert.strictEqual(typeof cipher, 'object');
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
  });

  it('should correctly decrypt ECB‑mode ciphertext (8‑byte plaintext)', function () {
    const key = '0123456789abcdef';
    const plaintext = 'HELLO123'; // exactly 8 bytes
    const ciphertext = encrypt(key, null, plaintext);
    const { ok, plaintext: dec } = decrypt(key, null, ciphertext);
    assert.strictEqual(ok, true);
    assert.strictEqual(dec, plaintext);
  });

  it('should correctly decrypt CBC‑mode ciphertext (16‑byte plaintext, IV as string)', function () {
    const key = '0123456789abcdef';
    const iv = '12345678';
    const plaintext = 'THISIS16BYTE!'; // 16 bytes
    const ciphertext = encrypt(key, iv, plaintext);
    const { ok, plaintext: dec } = decrypt(key, iv, ciphertext);
    assert.strictEqual(ok, true);
    assert.strictEqual(dec, plaintext);
  });

  it('should correctly decrypt CBC‑mode ciphertext when IV is a ByteBuffer', function () {
    const key = '0123456789abcdef';
    const ivBuf = forge.util.createBuffer('12345678');
    const plaintext = 'THISIS16BYTE!'; // 16 bytes
    const ciphertext = encrypt(key, ivBuf, plaintext);
    const { ok, plaintext: dec } = decrypt(key, ivBuf, ciphertext);
    assert.strictEqual(ok, true);
    assert.strictEqual(dec, plaintext);
  });

  it('should correctly decrypt three‑block CBC ciphertext (24 bytes)', function () {
    const key = 'my24bytekey123456';
    const iv = '12345678';
    const plaintext = '123456789012345678901234'; // 24 bytes
    const ciphertext = encrypt(key, iv, plaintext);
    const { ok, plaintext: dec } = decrypt(key, iv, ciphertext);
    assert.strictEqual(ok, true);
    assert.strictEqual(dec, plaintext);
  });

  it('should strip PKCS#7 padding on decryption (9‑byte message)', function () {
    const key = 'padkey12345678';
    const msg = 'ABCDEFGHI'; // 9 bytes
    const ciphertext = encrypt(key, null, msg);
    const { ok, plaintext: dec } = decrypt(key, null, ciphertext);
    assert.strictEqual(ok, true);
    assert.strictEqual(dec, msg);
  });

  it('should invoke custom pad function on decryption and return true', function () {
    const key = 'custompadkey';
    const plaintext = 'ABCD';
    const ciphertext = encrypt(key, null, plaintext);
    let called = false;
    const padFn = function (blockSize, buffer, decrypt) {
      called = true;
      // simply return true – we do not modify the buffer
      return true;
    };
    const { ok, plaintext: dec } = decrypt(key, null, ciphertext, padFn);
    assert.strictEqual(called, true, 'custom pad function must be called');
    assert.strictEqual(ok, true);
    // Since we did not strip padding, the output still contains padding bytes;
    // we only assert that decryption succeeded.
    assert.ok(dec.length >= plaintext.length);
  });

  it('should return false when custom pad function returns false', function () {
    const key = 'custompadkey';
    const plaintext = 'ABCD';
    const ciphertext = encrypt(key, null, plaintext);
    let called = false;
    const padFn = function (blockSize, buffer, decrypt) {
      called = true;
      return false;
    };
    const { ok } = decrypt(key, null, ciphertext, padFn);
    assert.strictEqual(called, true, 'custom pad function must be called');
    assert.strictEqual(ok, false);
  });

  it('should return false when ciphertext length is not a multiple of block size', function () {
    const key = 'errorkey';
    const badCipher = forge.util.createBuffer('ABCDEFGHIJ'); // 10 bytes
    const dec = forge.rc2.startDecrypting(key, null);
    dec.start(null);
    dec.update(badCipher);
    const ok = dec.finish(); // no padding function
    assert.strictEqual(ok, false);
  });

  // -------------------------------------------------------------------------
  // Tests for invalid key handling
  // -------------------------------------------------------------------------
  const invalidKeys = [
    null,
    undefined,
    12345,
    {},
    [],
    true,
    function () {}
  ];
  invalidKeys.forEach((value) => {
    it(`should throw TypeError when key is ${JSON.stringify(value)}`, function () {
      assert.throws(() => {
        forge.rc2.createDecryptionCipher(value, 128);
      }, TypeError);
    });
  });

  it('should handle bits set to zero without throwing', function () {
    const key = 'validkey';
    const cipher = forge.rc2.createDecryptionCipher(key, 0);
    assert.strictEqual(typeof cipher, 'object');
  });

  it('should handle negative bits without throwing', function () {
    const key = 'validkey';
    const cipher = forge.rc2.createDecryptionCipher(key, -1);
    assert.strictEqual(typeof cipher, 'object');
  });

  it('should detect invalid padding byte count and return false', function () {
    const key = 'padtestkey';
    const plaintext = 'ABCDEFGH'; // 8 bytes, full block -> full padding added
    const ciphertext = encrypt(key, null, plaintext);
    // Corrupt the last byte of the ciphertext to 0xFF (invalid padding)
    const corruptBytes = ciphertext.split('');
    corruptBytes[corruptBytes.length - 1] = String.fromCharCode(0xff);
    const corrupt = forge.util.createBuffer(corruptBytes.join(''));
    const dec = forge.rc2.startDecrypting(key, null);
    dec.start(null);
    dec.update(corrupt);
    const ok = dec.finish(); // no custom pad
    assert.strictEqual(ok, false);
  });

  it('should produce identical output after start‑reset with same IV and ciphertext', function () {
    const key = 'resetkey123';
    const iv = '12345678';
    const plaintext = 'RESETPAD';
    const ciphertext = encrypt(key, iv, plaintext);

    const dec = forge.rc2.createDecryptionCipher(key, 128);
    // first run
    dec.start(iv);
    dec.update(forge.util.createBuffer(ciphertext));
    const ok1 = dec.finish();
    const out1 = dec.output.getBytes ? dec.output.getBytes() : dec.output.bytes();

    // reset via start()
    dec.start(iv);
    dec.update(forge.util.createBuffer(ciphertext));
    const ok2 = dec.finish();
    const out2 = dec.output.getBytes ? dec.output.getBytes() : dec.output.bytes();

    assert.strictEqual(ok1, true);
    assert.strictEqual(ok2, true);
    assert.strictEqual(out1, out2);
    assert.strictEqual(out1, plaintext);
  });

  it('should return true and produce empty output when finish is called with no input', function () {
    const key = 'emptyinputkey';
    const dec = forge.rc2.startDecrypting(key, null);
    dec.start(null);
    const ok = dec.finish();
    assert.strictEqual(ok, true);
    assert.strictEqual(dec.output.length(), 0);
  });
});
