const assert = require('assert');
const aes = require('node-forge/lib/aes');

// Helper to treat 32‑bit words as unsigned integers.
const toUint32 = (arr) => arr.map((v) => v >>> 0);

describe('_updateBlock', function () {
  // Test vectors from NIST SP 800-38A (AES‑128, ECB)
  // Key:   2b7e1516 28aed2a6 abf71588 09cf4f3c
  // Plain: 3243f6a8 885a308d 313198a2 e0370734
  // Cipher:3925841d 02dc09fb dc118597 196a0b32
  const keyWords = [
    0x2b7e1516,
    0x28aed2a6,
    0xabf71588,
    0x09cf4f3c
  ];
  const plainWords = [
    0x3243f6a8,
    0x885a308d,
    0x313198a2,
    0xe0370734
  ];
  const cipherWords = [
    0x3925841d,
    0x02dc09fb,
    0xdc118597,
    0x196a0b32
  ];

  let encSchedule; // expanded key for encryption
  let decSchedule; // expanded key for decryption

  before(function () {
    // Ensure the internal tables are initialized and create key schedules.
    // _expandKey will call initialize() on first use.
    encSchedule = aes._expandKey(keyWords, false);
    decSchedule = aes._expandKey(keyWords, true);
  });

  it('should encrypt a single 16‑byte block correctly', function () {
    const output = new Array(4);
    aes._updateBlock(encSchedule, plainWords, output, false);
    // aes._updateBlock returns signed 32‑bit integers; convert to unsigned for comparison.
    assert.deepStrictEqual(toUint32(output), toUint32(cipherWords));
  });

  it('should decrypt a single 16‑byte block correctly', function () {
    const output = new Array(4);
    aes._updateBlock(decSchedule, cipherWords, output, true);
    assert.deepStrictEqual(toUint32(output), toUint32(plainWords));
  });
});
