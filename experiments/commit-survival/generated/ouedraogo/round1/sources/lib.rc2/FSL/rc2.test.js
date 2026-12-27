const assert = require('assert');
const forge = require('node-forge');
const rc2 = require('node-forge/lib/rc2');

describe('RC2 internal helpers (rol / ror)', function () {
  it('rol should rotate left correctly for a variety of values', function () {
    // basic no‑rotation
    assert.strictEqual(rc2.rol(0x1234, 0), 0x1234);
    // simple 4‑bit rotation
    // ((0x1234 << 4) & 0xffff) = 0x2340, (0x1234 >> 12) = 0x1
    // expected = 0x2341
    assert.strictEqual(rc2.rol(0x1234, 4), 0x2341);
    // rotation of all‑ones stays all‑ones
    assert.strictEqual(rc2.rol(0xFFFF, 1), 0xFFFF);
    // rotation that wraps the high bit to low bit
    // ((0x8001 << 1) & 0xffff) = 0x0002, (0x8001 >> 15) = 0x1 => 0x0003
    assert.strictEqual(rc2.rol(0x8001, 1), 0x0003);
  });

  it('ror should rotate right correctly for a variety of values', function () {
    // no rotation
    assert.strictEqual(rc2.ror(0x1234, 0), 0x1234);
    // 4‑bit rotation
    // ((0x1234 >> 4) = 0x0123), ((0x###Test START##
const assert = require('assert');
const forge = require('node-forge');
const rc2 = require('node-forge/lib/rc2');

describe('RC2 internal helpers (rol / ror)', function () {
  it('rol should rotate left correctly for a variety of values', function () {
    // basic no‑rotation
    assert.strictEqual(rc2.rol(0x1234, 0), 0x1234);
    // simple 4‑bit rotation
    // ((0x1234 << 4) & 0xffff) = 0x2340, (0x1234 >> 12) = 0x1
    // expected = 0x2341
    assert.strictEqual(rc2.rol(0x1234, 4), 0x2341);
    // rotation of all‑ones stays all‑ones
    assert.strictEqual(rc2.rol(0xFFFF, 1), 0xFFFF);
    // rotation that wraps the high bit to low bit
    // ((0x8001 << 1) & 0xffff) = 0x0002, (0x8001 >> 15) = 0x1 => 0x0003
    assert.strictEqual(rc2.rol(0x8001, 1), 0x0003);
  });

  it('ror should rotate right correctly for a variety of values', function () {
    // no rotation
    assert.strictEqual(rc2.ror(0x1234, 0), 0x1234);
    // 4‑bit rotation
    // ((0x1234 >> 4) = 0x0123), ((0x1234 << 12) & 0xffff) = 0x4000 => 0x4123
    assert.strictEqual(rc2.ror(0x1234, 4), 0x4123);
    // all‑ones stays all‑ones
    assert.strictEqual(rc2.ror(0xFFFF, 1), 0xFFFF);
    // high bit wrapped to low bit
    // ((0x8001 >> 1) = 0x4000), ((0x###Test START##
const assert = require('assert');
const forge = require('node-forge');
const rc2 = require('node-forge/lib/rc2');

describe('RC2 internal helpers (rol / ror)', function () {
  it('rol should rotate left correctly for a variety of values', function () {
    // basic no‑rotation
    assert.strictEqual(rc2.rol(0x1234, 0), 0x1234);
    // simple 4‑bit rotation
    // ((0x1234 << 4) & 0xffff) = 0x2340, (0x1234 >> 12) = 0x1
    // expected = 0x2341
    assert.strictEqual(rc2.rol(0x1234, 4), 0x2341);
    // rotation of all‑ones stays all‑ones
    assert.strictEqual(rc2.rol(0xFFFF, 1), 0xFFFF);
    // rotation that wraps the high bit to low bit
    // ((0x8001 << 1) & 0xffff) = 0x0002, (0x8001 >> 15) = 0x1 => 0x0003
    assert.strictEqual(rc2.rol(0x8001, 1), 0x0003);
  });

  it('ror should rotate right correctly for a variety of values', function () {
    // no rotation
    assert.strictEqual(rc2.ror(0x1234, 0), 0x1234);
    // 4‑bit rotation
    // ((0x1234 >> 4) = 0x0123), ((0x1234 << 12) & 0xffff) = 0x4000 => 0x4123
    assert.strictEqual(rc2.ror(0x1234, 4), 0x4123);
    // all‑ones stays all‑ones
    assert.strictEqual(rc2.ror(0xFFFF, 1), 0xFFFF);
    // high bit wrapped to low bit
    // ((0x8001 >> 1) = 0x4000), ((0x8001 << 15) & 0xffff) = 0x0002 => 0x4002
    assert.strictEqual(rc2.ror(0x8001, 1), 0x4002);
  });

  it('rol and ror are inverse operations for random 16‑bit values', function () {
    for (let i = 0; i < 1000; i++) {
      const word = Math.floor(Math.random() * 0x10000);
      const bits = Math.floor(Math.random() * 16);
      const rotated = rc2.rol(word, bits);
      const back = rc2.ror(rotated, bits);
      assert.strictEqual(back, word, `failed for word=0x${word.toString(16)} bits=${bits}`);
    }
  });
});

describe('RC2 cipher (createCipher via public API)', function () {
  const key = '0123456789abcdef'; // 16‑byte key
  const iv = '12345678'; // 8‑byte IV for CBC

  function encrypt(key, iv, plaintext) {
    const cipher = rc2.startEncrypting(key, iv);
    cipher.update(forge.util.createBuffer(plaintext));
    cipher.finish(); // PKCS#7 padding is applied automatically
    return cipher.output.getBytes();
  }

  function decrypt(key, iv, ciphertext) {
    const cipher = rc2.startDecrypting(key, iv);
    cipher.update(forge.util.createBuffer(ciphertext));
    const ok = cipher.finish(); // removes PKCS#7 padding
    return { ok, data: cipher.output.getBytes() };
  }

  it('encrypts and decrypts correctly in CBC mode with padding', function () {
    const plaintext = 'HelloWorld!!'; // 13 bytes → 2 blocks after padding
    const ciphertext = encrypt(key, iv, plaintext);
    // ciphertext length must be a multiple of 8
    assert.strictEqual(ciphertext.length % 8, 0);
    const { ok, data } = decrypt(key, iv, ciphertext);
    assert.ok(ok, 'decryption reported failure');
    assert.strictEqual(data, plaintext);
  });

  it('encrypts and decrypts correctly in ECB mode (no IV) with padding', function () {
    const plaintext = 'ABCDEFG'; // 7 bytes → one padded block
    const ciphertext = encrypt(key, null, plaintext);
    assert.strictEqual(ciphertext.length, 8);
    const { ok, data } = decrypt(key, null, ciphertext);
    assert.ok(ok);
    assert.strictEqual(data, plaintext);
  });

  it('handles empty plaintext (produces a full padding block)', function () {
    const ciphertext = encrypt(key, null, '');
    assert.strictEqual(ciphertext.length, 8);
    // each padding byte should be 0x08
    const padByte = ciphertext.charCodeAt(0);
    for (let i = 0###Test START##
const assert = require('assert');
const forge = require('node-forge');
const rc2 = require('node-forge/lib/rc2');

describe('RC2 internal helpers (rol / ror)', function () {
  it('rol should rotate left correctly for a variety of values', function () {
    // basic no‑rotation
    assert.strictEqual(rc2.rol(0x1234, 0), 0x1234);
    // simple 4‑bit rotation
    // ((0x1234 << 4) & 0xffff) = 0x2340, (0x1234 >> 12) = 0x1
    // expected = 0x2341
    assert.strictEqual(rc2.rol(0x1234, 4), 0x2341);
    // rotation of all‑ones stays all‑ones
    assert.strictEqual(rc2.rol(0xFFFF, 1), 0xFFFF);
    // rotation that wraps the high bit to low bit
    // ((0x8001 << 1) & 0xffff) = 0x0002, (0x8001 >> 15) = 0x1 => 0x0003
    assert.strictEqual(rc2.rol(0x8001, 1), 0x0003);
  });

  it('ror should rotate right correctly for a variety of values', function () {
    // no rotation
    assert.strictEqual(rc2.ror(0x1234, 0), 0x1234);
    // 4‑bit rotation
    // ((0x1234 >> 4) = 0x0123), ((0x1234 << 12) & 0xffff) = 0x4000 => 0x4123
    assert.strictEqual(rc2.ror(0x1234, 4), 0x4123);
    // all‑ones stays all‑ones
    assert.strictEqual(rc2.ror(0xFFFF, 1), 0xFFFF);
    // high bit wrapped to low bit
    // ((0x8001 >> 1) = 0x4000), ((0x8001 << 15) & 0xffff) = 0x0002 => 0x4002
    assert.strictEqual(rc2.ror(0x8001, 1), 0x4002);
  });

  it('rol and ror are inverse operations for random 16‑bit values', function () {
    for (let i = 0; i < 1000; i++) {
      const word = Math.floor(Math.random() * 0x10000);
      const bits = Math.floor(Math.random() * 16);
      const rotated = rc2.rol(word, bits);
      const back = rc2.ror(rotated, bits);
      assert.strictEqual(back, word, `failed for word=0x${word.toString(16)} bits=${bits}`);
    }
  });
});

describe('RC2 cipher (createCipher via public API)', function () {
  const key = '0123456789abcdef'; // 16‑byte key
  const iv = '12345678'; // 8‑byte IV for CBC

  function encrypt(key, iv, plaintext) {
    const cipher = rc2.startEncrypting(key, iv);
    cipher.update(forge.util.createBuffer(plaintext));
    cipher.finish(); // PKCS#7 padding is applied automatically
    return cipher.output.getBytes();
  }

  function decrypt(key, iv, ciphertext) {
    const cipher = rc2.startDecrypting(key, iv);
    cipher.update(forge.util.createBuffer(ciphertext));
    const ok = cipher.finish(); // removes PKCS#7 padding
    return { ok, data: cipher.output.getBytes() };
  }

  it('encrypts and decrypts correctly in CBC mode with padding', function () {
    const plaintext = 'HelloWorld!!'; // 13 bytes → 2 blocks after padding
    const ciphertext = encrypt(key, iv, plaintext);
    // ciphertext length must be a multiple of 8
    assert.strictEqual(ciphertext.length % 8, 0);
    const { ok, data } = decrypt(key, iv, ciphertext);
    assert.ok(ok, 'decryption reported failure');
    assert.strictEqual(data, plaintext);
  });

  it('encrypts and decrypts correctly in ECB mode (no IV) with padding', function () {
    const plaintext = 'ABCDEFG'; // 7 bytes → one padded block
    const ciphertext = encrypt(key, null, plaintext);
    assert.strictEqual(ciphertext.length, 8);
    const { ok, data } = decrypt(key, null, ciphertext);
    assert.ok(ok);
    assert.strictEqual(data, plaintext);
  });

  it('handles empty plaintext (produces a full padding block)', function () {
    const ciphertext = encrypt(key, null, '');
    assert.strictEqual(ciphertext.length, 8);
    // each padding byte should be 0x08
    const padByte = ciphertext.charCodeAt(0);
    for (let i = 0; i < 8; i++) {
      assert.strictEqual(ciphertext.charCodeAt(i), padByte);
    }
    const { ok, data } = decrypt(key, null, ciphertext);
    assert.ok(ok);
    assert.strictEqual(data, '');
  });

  it('detects invalid PKCS#7 padding on decryption', function () {
    const plaintext = 'TestData';
    const ciphertext = encrypt(key, iv, plaintext);
    // corrupt the last padding byte
    const corrupted = ciphertext.slice(0, -1) + String.fromCharCode(0xFF);
    const { ok, data } = decrypt(key, iv, corrupted);
    assert.strictEqual(ok, false, 'decryption should fail due to bad padding');
    // when padding is bad, output buffer should be untouched (empty string)
    assert.strictEqual(data, '');
  });

  it('fails when decrypting data that is not a multiple of the block size', function () {
    const badCipher = 'abcd'; // 4 bytes, not a multiple of 8
    const cipher = rc2.startDecrypting(key, null);
    cipher.update(forge.util.createBuffer(badCipher));
    const ok = cipher.finish();
    assert.strictEqual(ok, false, 'finish should return false for non‑block‑aligned input');
  });

  it('uses the same key schedule for encryption and decryption (round‑trip test)', function () {
    const plaintext = 'RoundTripData1234567890';
    const ciphertext = encrypt(key, iv, plaintext);
    const { ok, data } = decrypt(key, iv, ciphertext);
    assert.ok(ok);
    assert.strictEqual(data, plaintext);
  });
});
