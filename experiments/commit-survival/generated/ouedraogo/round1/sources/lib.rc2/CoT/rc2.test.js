/**
 * rc2.test.js
 *
 * Comprehensive Mocha test suite for the `node-forge/lib/rc2` module.
 *
 * The tests cover:
 *   1. Exported API inspection (signatures).
 *   2. Basic functional tests (encryption ↔ decryption round‑trip).
 *   3. Edge‑case and error handling for key expansion, padding,
 *      and block‑size validation.
 *
 * Run with:
 *   $ mocha rc2.test.js
 */

const assert = require('assert');
const rc2 = require('node-forge/lib/rc2');
const forge = require('node-forge'); // for util functions & buffers

/** ----------------------------------------------------------------------
 * 1. Exported functions and their signatures
 * ---------------------------------------------------------------------- */
describe('rc2 module API', function () {
  it('should expose the expected exported functions', function () {
    const expected = [
      'expandKey',
      'startEncrypting',
      'createEncryptionCipher',
      'startDecrypting',
      'createDecryptionCipher'
    ];
    expected.forEach(fn => {
      assert.strictEqual(typeof rc2[fn], 'function', `${fn} should be exported`);
    });
  });

  it('should have the correct signatures (argument count)', function () {
    // expandKey(key, effKeyBits)
    assert.strictEqual(rc2.expandKey.length, 2);
    // startEncrypting(key, iv, output)
    assert.strictEqual(rc2.startEncrypting.length, 3);
    // createEncryptionCipher(key, bits)
    assert.strictEqual(rc2.createEncryptionCipher.length, 2);
    // startDecrypting(key, iv, output)
    assert.strictEqual(rc2.startDecrypting.length, 3);
    // createDecryptionCipher(key, bits)
    assert.strictEqual(rc2.createDecryptionCipher.length, 2);
  });
});

/** ----------------------------------------------------------------------
 * 2. Helper utilities for the tests
 * ---------------------------------------------------------------------- */
function hexToBytes(hex) {
  const buf = forge.util.createBuffer();
  buf.putBytes(forge.util.hexToBytes(hex));
  return buf;
}

/**
 * Simple PKCS#7 padding function that can be passed to `finish`.
 * It mimics the internal default behaviour.
 */
function pkcs7Pad(blockSize, buffer, decrypt) {
  if (decrypt) {
    // remove padding – this is *not* used in the tests (we rely on default)
    return true;
  }
  const padding = blockSize - (buffer.length() % blockSize);
  buffer.fillWithByte(padding, padding);
  return true;
}

/** ----------------------------------------------------------------------
 * 3. Basic round‑trip encryption / decryption tests
 * ---------------------------------------------------------------------- */
describe('RC2 encryption/decryption (basic functionality)', function () {
  const keyStr = '0123456789abcdef'; // 16‑byte key
  const ivStr = '12345678';          // 8‑byte IV for CBC

  const plaintext = forge.util.createBuffer('The quick brown fox jumps over the lazy dog');

  it('should correctly encrypt and decrypt in ECB mode (no IV)', function () {
    const encryptCipher = rc2.createEncryptionCipher(keyStr, 128);
    encryptCipher.start(null);            // ECB → iv = null
    encryptCipher.update(plaintext);
    encryptCipher.finish();                // default PKCS#7 padding
    const ciphertext = encryptCipher.output.getBytes();

    const decryptCipher = rc2.createDecryptionCipher(keyStr, 128);
    decryptCipher.start(null);
    decryptCipher.update(forge.util.createBuffer(ciphertext));
    decryptCipher.finish();

    const result = decryptCipher.output.getBytes();
    assert.strictEqual(result, plaintext.getBytes(),
      'Decrypted text must equal original plaintext (ECB)');
  });

  it('should correctly encrypt and decrypt in CBC mode (with IV)', function () {
    const encryptCipher = rc2.createEncryptionCipher(keyStr, 128);
    encryptCipher.start(ivStr);
    encryptCipher.update(plaintext);
    encryptCipher.finish();
    const ciphertext = encryptCipher.output.getBytes();

    const decryptCipher = rc2.createDecryptionCipher(keyStr, 128);
    decryptCipher.start(ivStr);
    decryptCipher.update(forge.util.createBuffer(ciphertext));
    decryptCipher.finish();

    const result = decryptCipher.output.getBytes();
    assert.strictEqual(result, plaintext.getBytes(),
      'Decrypted text must equal original plaintext (CBC)');
  });
});

/** ----------------------------------------------------------------------
 * 4. Edge‑case tests for `expandKey`
 * ---------------------------------------------------------------------- */
describe('rc2.expandKey – edge cases', function () {
  it('should accept a string key and return a ByteBuffer of length 128', function () {
    const key = 'a'; // 1‑byte key (minimum)
    const expanded = rc2.expandKey(key);
    assert.ok(forge.util.isByteBuffer(expanded), 'Result must be a ByteBuffer');
    assert.strictEqual(expanded.length(), 128);
  });

  it('should accept a Buffer (ByteBuffer) key directly', function () {
    const keyBuf = forge.util.createBuffer('shortkey');
    const expanded = rc2.expandKey(keyBuf);
    assert.strictEqual(expanded.length(), 128);
  });

  it('should default to 128 effective key bits when omitted', function () {
    const expanded = rc2.expandKey('testkey');
    // No direct observable difference, but the function must not throw.
    assert.strictEqual(expanded.length(), 128);
  });

  it('should handle non‑standard effective key bits (e.g., 9 bits)', function () {
    const expanded = rc2.expandKey('testkey', 9);
    assert.strictEqual(expanded.length(), 128);
  });

  it('should throw or error when key length is zero', function () {
    assert.throws(() => {
      rc2.expandKey('', 128);
    }, /TypeError|Error|cannot|undefined/, 'Zero‑length key should cause an exception');
  });

  it('should handle very long keys (up to 128 bytes) without error', function () {
    const longKey = 'a'.repeat(128);
    const expanded = rc2.expandKey(longKey, 128);
    assert.strictEqual(expanded.length(), 128);
  });
});

/** ----------------------------------------------------------------------
 * 5. Tests that exercise the internal `rol` / `ror` logic via cipher rounds
 * ---------------------------------------------------------------------- */
describe('Internal rotation helpers (rol / ror) exercised via cipher', function () {
  const key = '0123456789abcdef';
  const iv = '12345678';
  const plain = forge.util.createBuffer('12345678'); // exactly one block

  it('encrypting then decrypting must be inverse – validates rol/ror', function () {
    const enc = rc2.createEncryptionCipher(key, 128);
    enc.start(iv);
    enc.update(plain);
    enc.finish();
    const ct = enc.output.getBytes();

    const dec = rc2.createDecryptionCipher(key, 128);
    dec.start(iv);
    dec.update(forge.util.createBuffer(ct));
    dec.finish();

    const recovered = dec.output.getBytes();
    assert.strictEqual(recovered, plain.getBytes(),
      'Decrypted block must match original (rotation logic validated)');
  });
});

/** ----------------------------------------------------------------------
 * 6. Padding and block‑size validation
 * ---------------------------------------------------------------------- */
describe('Padding and block‑size handling', function () {
  const key = '0123456789abcdef';
  const iv = null; // ECB mode for simplicity

  it('finish() should add PKCS#7 padding when encrypting incomplete block', function () {
    const shortPlain = forge.util.createBuffer('ABC'); // 3 bytes
    const enc = rc2.createEncryptionCipher(key, 128);
    enc.start(iv);
    enc.update(shortPlain);
    enc.finish(); // default padding

    const ctBuf = enc.output;
    assert.strictEqual(ctBuf.length() % 8, 0, 'Ciphertext length must be multiple of block size');
  });

  it('decrypting data with invalid padding should cause finish() to return false', function () {
    // Create a ciphertext with bad padding manually
    const enc = rc2.createEncryptionCipher(key, 128);
    enc.start(iv);
    enc.update(forge.util.createBuffer('ABCDEFGH')); // exactly one block
    enc.finish();

    // Corrupt the last padding byte
    const ct = enc.output.getBytes();
    const badCt = ct.slice(0, -1) + String.fromCharCode(0xFF); // invalid padding

    const dec = rc2.createDecryptionCipher(key, 128);
    dec.start(iv);
    dec.update(forge.util.createBuffer(badCt));
    const ok = dec.finish(); // should detect bad padding

    assert.strictEqual(ok, false, 'finish() must return false on bad padding');
  });

  it('custom padding function should be honoured during encryption', function () {
    const plain = forge.util.createBuffer('HELLO'); // 5 bytes
    const enc = rc2.createEncryptionCipher(key, 128);
    enc.start(iv);
    enc.update(plain);
    const customPad = function (blockSize, buffer, decrypt) {
      // Simple padding: fill with 0x00 bytes
      if (!decrypt) {
        const padLen = blockSize - (buffer.length() % blockSize);
        buffer.fillWithByte(0x00, padLen);
      }
      return true;
    };
    enc.finish(customPad);
    const ct = enc.output.getBytes();

    // Decrypt with default padding (which will treat trailing 0x00 as valid padding)
    const dec = rc2.createDecryptionCipher(key, 128);
    dec.start(iv);
    dec.update(forge.util.createBuffer(ct));
    const ok = dec.finish(); // default padding removal
    assert.strictEqual(ok, true);
    const recovered = dec.output.getBytes().replace(/\0+$/,''); // strip our 0 padding
    assert.strictEqual(recovered, plain.getBytes());
  });
});

/** ----------------------------------------------------------------------
 * 7. Verification of cipher object shape
 * ---------------------------------------------------------------------- */
describe('Cipher object structure', function () {
  it('createEncryptionCipher should return an object with start, update, finish, output', function () {
    const cipher = rc2.createEncryptionCipher('key', 128);
    ['start', 'update', 'finish', 'output'].forEach(prop => {
      assert.ok(prop in cipher, `cipher must have ${prop}`);
    });
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
  });

  it('createDecryptionCipher should return a similar object', function () {
    const cipher = rc2.createDecryptionCipher('key', 128);
    ['start', 'update', 'finish', 'output'].forEach(prop => {
      assert.ok(prop in cipher);
    });
  });
});
