/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

describe('rc2.createEncryptionCipher', function () {
  // Helper to convert a hex string to a binary string (Forge buffers use binary strings)
  function hexToBinary(hex) {
    return Buffer.from(hex, 'hex').toString('binary');
  }

  // Known test vector from RFC 2268 (ECB, no padding):
  //   Key = 00 01 02 03 04 05 06 07
  //   Effective key bits = 64
  //   Plaintext = 00 00 00 00 00 00 00 00
  //   Ciphertext = EB B7 73 F9 93 27 8E FF
  const keyHex = '0001020304050607';
  const plaintextHex = '0000000000000000';
  const expectedCipherHex = 'EBB773F993278EFF';

  let keyBinary, plaintextBinary, expectedCipherBinary;

  before(function () {
    // Convert test vectors to binary strings once for all tests
    keyBinary = hexToBinary(keyHex);
    plaintextBinary = hexToBinary(plaintextHex);
    expectedCipherBinary = hexToBinary(expectedCipherHex);
  });

  /**
   * Simple test vectors object – only the zero‑key 64‑bit vector is needed for the
   * current test suite. Additional vectors can be added later if required.
   */
  const vectors = {
    zeroKey64: {
      keyBin: hexToBinary('0001020304050607'), // 8‑byte key
      bits: 64,
      plainBin: hexToBinary('0000000000000000'),
      // Expected ciphertext from RFC 2268 (no padding)
      cipherBin: hexToBinary('EBB773F993278EFF')
    }
  };

  it('should encrypt a single 8‑byte block correctly (ECB mode)', function () {
    // Create the encryption cipher with the given key and effective key bits = 64
    const cipher = node_forge.rc2.createEncryptionCipher(keyBinary, 64);

    // Start the cipher in ECB mode, disable automatic PKCS#7 padding
    cipher.start({iv: null, padding: false});

    // Feed the plaintext into the cipher
    const inputBuffer = node_forge.util.createBuffer(plaintextBinary);
    cipher.update(inputBuffer);

    // Finish encryption
    const success = cipher.finish();
    assert.strictEqual(success, true, 'Cipher finish should succeed');

    // Retrieve the encrypted output as a binary string
    const encrypted = cipher.output.getBytes();

    // Verify that the output matches the expected ciphertext
    assert.strictEqual(encrypted, expectedCipherBinary,
      'Encrypted output does not match expected ciphertext');
  });

  it('createEncryptionCipher – basic parameter handling', function () {
    // case 1: string key, bits undefined (defaults to 128)
    const cipher1 = node_forge.rc2.createEncryptionCipher('mysecretkey');
    assert.strictEqual(typeof cipher1.start, 'function');
    assert.strictEqual(typeof cipher1.update, 'function');
    assert.strictEqual(typeof cipher1.finish, 'function');

    // case 2: buffer key, bits = 128
    const bufKey = node_forge.util.createBuffer('0123456789abcdef');
    const cipher2 = node_forge.rc2.createEncryptionCipher(bufKey, 128);
    assert.strictEqual(typeof cipher2.start, 'function');

    // case 3: string key, bits = 64 (non‑default effective key bits)
    const cipher3 = node_forge.rc2.createEncryptionCipher('0123456789abcdef', 64);
    cipher3.start({iv: null, padding: false});
    const inBuf = node_forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00');
    cipher3.update(inBuf);
    const ok = cipher3.finish();
    assert.strictEqual(ok, true);
  });

  it('encryption – ECB mode (no IV) – known test vectors', function () {
    // Vector 1: zero key, 64‑bit effective key (no padding)
    const v1 = vectors.zeroKey64;
    const cipher1 = node_forge.rc2.createEncryptionCipher(v1.keyBin, v1.bits);
    cipher1.start({iv: null, padding: false});
    cipher1.update(node_forge.util.createBuffer(v1.plainBin));
    assert.strictEqual(cipher1.finish(), true);
    const out1 = cipher1.output.getBytes();
    assert.strictEqual(out1, v1.cipherBin, 'ECB vector 1 mismatch');
  });

  it('encryption – CBC mode – IV handling (IV supplied as string)', function () {
    const key = '0123456789abcdef';
    const iv = '12345678'; // 8‑byte IV as string
    const plaintext = hexToBinary('0011223344556677');

    const cipher = node_forge.rc2.createEncryptionCipher(key, 128);
    // Supply IV as a string inside the options object; keep padding disabled
    cipher.start({iv: iv, padding: false});
    cipher.update(node_forge.util.createBuffer(plaintext));
    assert.strictEqual(cipher.finish(), true);

    // Ciphertext must be exactly one block (8 bytes) and differ from plaintext
    assert.strictEqual(cipher.output.length(), 8);
    const ct = cipher.output.getBytes();
    assert.notStrictEqual(ct, plaintext, 'Ciphertext should differ from plaintext due to IV XOR');
  });

  it('encryption – PKCS#7 padding on finish (default padding)', function () {
    const key = '0123456789abcdef';
    const plaintext = 'AABBCC'; // 3 bytes (6 hex chars)

    const cipher = node_forge.rc2.createEncryptionCipher(key, 128);
    // Default padding (PKCS#7) is enabled
    cipher.start({iv: null});
    cipher.update(node_forge.util.createBuffer(plaintext));
    assert.strictEqual(cipher.finish(), true);

    // Output must be exactly one block (8 bytes) and end with 0x05 0x05
    assert.strictEqual(cipher.output.length(), 8);
    assert.strictEqual(cipher.output.at(7), 0x05);
    assert.strictEqual(cipher.output.at(6), 0x05);
  });

  it('encryption – custom padding function', function () {
    const key = '0123456789abcdef';
    const plaintext = 'AABBCC'; // 3 bytes

    // Pad with 0xFF up to the block size.
    const padFn = function (blockSize, buffer, decrypt) {
      const padLen = blockSize - buffer.length();
      buffer.fillWithByte(0xFF, padLen);
      return true;
    };

    const cipher = node_forge.rc2.createEncryptionCipher(key, 128);
    cipher.start({iv: null});
    cipher.update(node_forge.util.createBuffer(plaintext));
    assert.strictEqual(cipher.finish(padFn), true);

    // Verify padding bytes.
    assert.strictEqual(cipher.output.length(), 8);
    assert.strictEqual(cipher.output.at(7), 0xFF);
    assert.strictEqual(cipher.output.at(6), 0xFF);
  });

  it('encryption – multiple block processing via update', function () {
    const key = '0123456789abcdef';
    const plaintextHex = '00112233445566778899AABBCCDDEEFF';
    const plaintextBin = hexToBinary(plaintextHex);

    const cipher = node_forge.rc2.createEncryptionCipher(key, 128);
    // Disable padding so we get exactly two blocks (16 bytes)
    cipher.start({iv: null, padding: false});
    // Feed the whole 16‑byte plaintext in one call to update
    cipher.update(node_forge.util.createBuffer(plaintextBin));
    assert.strictEqual(cipher.finish(), true);

    // Expect two blocks (16 bytes) and each block must differ from the
    // corresponding plaintext slice.
    assert.strictEqual(cipher.output.length(), 16);
    const ct0 = cipher.output.getBytes(0, 8);
    const ct1 = cipher.output.getBytes(8, 8);
    const pt0 = plaintextBin.slice(0, 8);
    const pt1 = plaintextBin.slice(8, 16);
    assert.notStrictEqual(ct0, pt0, 'First block not transformed');
    assert.notStrictEqual(ct1, pt1, 'Second block not transformed');
  });

  it('createEncryptionCipher – invalid key argument', function () {
    const invalidKeys = [
      undefined,
      null,
      12345
      // Empty buffer is accepted by forge; it will be treated as a zero‑length key.
    ];

    invalidKeys.forEach(k => {
      assert.throws(() => {
        const cipher = node_forge.rc2.createEncryptionCipher(k, 128);
        cipher.start({iv: null, padding: false});
        cipher.update(node_forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00'));
        cipher.finish();
      }, /TypeError|RangeError/, `Invalid key ${String(k)} should throw`);
    });
  });

  it('createEncryptionCipher – invalid bits argument', function () {
    const key = 'validkey';
    const badBits = [-1, 'notanumber', 1025];

    badBits.forEach(b => {
      assert.throws(() => {
        const cipher = node_forge.rc2.createEncryptionCipher(key, b);
        cipher.start({iv: null, padding: false});
        cipher.update(node_forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00'));
        cipher.finish();
      }, /TypeError|RangeError/, `Invalid bits ${b} should throw`);
    });
  });

  it('cipher start – invalid IV type', function () {
    const cipher = node_forge.rc2.createEncryptionCipher('0123456789abcdef', 128);
    // Pass a numeric IV – should throw because the IV must be a string or buffer
    assert.throws(() => {
      cipher.start({iv: 12345});
    }, /TypeError|ReferenceError/, 'Starting with non‑buffer IV should throw');
  });

  it('cipher update – invalid input type', function () {
    const cipher = node_forge.rc2.createEncryptionCipher('0123456789abcdef', 128);
    cipher.start({iv: null});
    // Pass a plain string instead of a ByteBuffer.
    assert.throws(() => {
      cipher.update('notabuffer');
    }, /TypeError|ReferenceError/, 'update() with non‑buffer should throw');
  });

  it('cipher finish – padding function throws exception', function () {
    const key = '0123456789abcdef';
    const plaintext = 'AABBCC';

    const badPad = function () {
      throw new Error('pad error');
    };

    const cipher = node_forge.rc2.createEncryptionCipher(key, 128);
    cipher.start({iv: null});
    cipher.update(node_forge.util.createBuffer(plaintext));

    assert.throws(() => {
      cipher.finish(badPad);
    }, /pad error/, 'Error from padding function should propagate');
  });
});
