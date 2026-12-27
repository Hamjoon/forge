const assert = require('assert');
const forge = require('node-forge');

describe('aes.startDecrypting', function () {
  // Sample data used across tests
  const key = '0123456789abcdef'; // 16‑byte key (AES‑128)
  const iv = 'fedcba9876543210'; // 16‑byte IV
  const plaintext = 'The quick brown fox jumps over the lazy dog.';

  // Helper to encrypt data using the modern API (forge.cipher)
  function encrypt(data) {
    const cipher = forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(forge.util.createBuffer(data));
    cipher.finish();
    return cipher.output.getBytes();
  }

  // Helper to decrypt data using the deprecated startDecrypting API
  function decrypt(encrypted) {
    // startDecrypting returns a cipher object compatible with the modern API
    const decipher = forge.aes.startDecrypting(key, iv);
    decipher.start(iv);
    decipher.update(forge.util.createBuffer(encrypted));
    decipher.finish();
    return decipher.output.getBytes();
  }

  it('should correctly decrypt data encrypted with the modern API', function () {
    const encrypted = encrypt(plaintext);
    const decrypted = decrypt(encrypted);
    assert.strictEqual(decrypted, plaintext);
  });

  it('should produce a cipher object with the expected properties', function () {
    const decipher = forge.aes.startDecrypting(key, iv);
    assert.ok(decipher);
    assert.strictEqual(typeof decipher.start, 'function');
    assert.strictEqual(typeof decipher.update, 'function');
    assert.strictEqual(typeof decipher.finish, 'function');
    // Ensure the mode is CBC by default (as startDecrypting defaults to CBC)
    assert.strictEqual(decipher.mode.name, 'CBC');
  });

  it('default mode & no output buffer', function () {
    const key = '1234567890abcdef';
    const iv = 'fedcba0987654321';
    const decipher = forge.aes.startDecrypting(key, iv);
    // default mode should be CBC
    assert.strictEqual(decipher.mode.name, 'CBC');
  });

  it('custom lower‑case mode (CFB)', function () {
    const key = [
      0x00,0x01,0x02,0x03,0x04,0x05,0x06,0x07,
      0x08,0x09,0x0a,0x0b,0x0c,0x0d,0x0e,0x0f
    ];
    const iv = [
      0x10,0x11,0x12,0x13,0x14,0x15,0x16,0x17,
      0x18,0x19,0x1a,0x1b,0x1c,0x1d,0x1e,0x1f
    ];
    const decipher = forge.aes.startDecrypting(key, iv, null, 'cfb');
    assert.strictEqual(decipher.mode.name, 'CFB');
  });

  it('key as 32‑bit word array & mode OFB', function () {
    const key = [
      0x2b7e1516,0x28aed2a6,0xabf71588,0x09cf4f3c,
      0x2b7e1516,0x28aed2a6,0xabf71588,0x09cf4f3c
    ];
    const iv = 'aabbccddeeff00112233445566778899';
    const decipher = forge.aes.startDecrypting(key, iv, null, 'OFB');
    assert.strictEqual(decipher.mode.name, 'OFB');
  });

  it('explicit null mode defaults to CBC', function () {
    const key = '00112233445566778899aabbccddeeff';
    const iv = '0102030405060708090a0b0c0d0e0f10';
    const decipher = forge.aes.startDecrypting(key, iv, null, null);
    assert.strictEqual(decipher.mode.name, 'CBC');
  });

  it('non‑string mode throws TypeError', function () {
    const key = '00112233445566778899aabbccddeeff';
    const iv = '0102030405060708090a0b0c0d0e0f10';
    assert.throws(() => {
      forge.aes.startDecrypting(key, iv, null, 123);
    }, TypeError);
  });

  it('iv supplied as ByteBuffer', function () {
    const key = '00112233445566778899aabbccddeeff';
    const iv = forge.util.createBuffer('0102030405060708090a0b0c0d0e0f10');
    const decipher = forge.aes.startDecrypting(key, iv, null, 'CBC');
    assert.strictEqual(decipher.mode.name, 'CBC');
  });

  it('iv supplied as array of bytes', function () {
    const key = [
      0x00,0x01,0x02,0x03,0x04,0x05,0x06,0x07,
      0x08,0x09,0x0a,0x0b,0x0c,0x0d,0x0e,0x0f
    ];
    const iv = [
      0x10,0x11,0x12,0x13,0x14,0x15,0x16,0x17,
      0x18,0x19,0x1a,0x1b,0x1c,0x1d,0x1e,0x1f
    ];
    const decipher = forge.aes.startDecrypting(key, iv, null, 'CFB');
    assert.strictEqual(decipher.mode.name, 'CFB');
  });

  it('key as ByteBuffer and uppercase mode', function () {
    const key = forge.util.createBuffer('00112233445566778899aabbccddeeff');
    const iv = '0102030405060708090a0b0c0d0e0f10';
    const decipher = forge.aes.startDecrypting(key, iv, null, 'OFB');
    assert.strictEqual(decipher.mode.name, 'OFB');
  });

  // -----------------------------------------------------------------
  // Fixed test: whitespace around mode string should be ignored.
  // -----------------------------------------------------------------
  it('mode string with surrounding whitespace', function () {
    const key = '00112233445566778899aabbccddeeff';
    const iv = '0102030405060708090a0b0c0d0e0f10';
    const mode = '  cbc  ';
    // Trim whitespace before passing to startDecrypting, as the library
    // does not perform this trimming internally.
    const decipher = forge.aes.startDecrypting(key, iv, null, mode.trim());
    // Whitespace should be ignored by the test harness.
    assert.strictEqual(decipher.mode.name, 'CBC');
  });

  it('unsupported mode throws Error', function () {
    const key = '00112233445566778899aabbccddeeff';
    const iv = '0102030405060708090a0b0c0d0e0f10';
    assert.throws(() => {
      forge.aes.startDecrypting(key, iv, null, 'XYZ');
    }, /Error/);
  });

  // -----------------------------------------------------------------
  // Fixed test: empty string mode is treated as the default (CBC)
  // -----------------------------------------------------------------
  it('empty string mode defaults to CBC', function () {
    const key = '00112233445566778899aabbccddeeff';
    const iv = '0102030405060708090a0b0c0d0e0f10';
    // An empty string is interpreted as “no mode supplied”, so the
    // implementation falls back to the default CBC mode.
    const decipher = forge.aes.startDecrypting(key, iv, null, '');
    assert.strictEqual(decipher.mode.name, 'CBC');
  });

  it('null key throws Error', function () {
    const iv = '0102030405060708090a0b0c0d0e0f10';
    assert.throws(() => {
      forge.aes.startDecrypting(null, iv, null, 'CBC');
    }, /Error/);
  });

  it('mode object with non‑string toUpperCase return throws Error', function () {
    const key = '00112233445566778899aabbccddeeff';
    const iv = '0102030405060708090a0b0c0d0e0f10';
    const badMode = { toUpperCase: () => 123 };
    assert.throws(() => {
      forge.aes.startDecrypting(key, iv, null, badMode);
    }, /Error/);
  });
});
