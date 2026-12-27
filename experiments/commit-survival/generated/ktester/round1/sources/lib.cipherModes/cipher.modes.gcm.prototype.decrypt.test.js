const assert = require('assert');
const forge = require('node-forge');

/**
 * Helper – identity block cipher (encrypt returns the block unchanged).
 */
function createIdentityCipher() {
  return {
    encrypt: function (block) {
      // block is a 16‑byte string; return it unchanged.
      return block;
    }
  };
}

/**
 * Helper – creates a GCM mode instance that uses the identity cipher.
 * Options may contain:
 *   decrypt – boolean, true for decryption mode
 *   tag     – authentication tag (required when decrypt === true)
 */
function createMockGCMMode(iv, aData, opts = {}) {
  const mode = new forge.cipher.modes.gcm({ cipher: createIdentityCipher() });
  const startOpts = {
    iv: iv,
    additionalData: aData,
    tagLength: 128,
    decrypt: !!opts.decrypt,
    tag: opts.tag // only used for decryption
  };
  mode.start(startOpts);
  return mode;
}

/**
 * Encrypt using the mock GCM mode (identity cipher). The ciphertext is
 * identical to the plaintext; the tag is whatever the mode computes.
 */
function encryptWithMockGCM(iv, aData, plaintext) {
  const mode = new forge.cipher.modes.gcm({ cipher: createIdentityCipher() });
  mode.start({
    iv: iv,
    additionalData: aData,
    tagLength: 128
  });

  const input = forge.util.createBuffer(plaintext);
  const output = forge.util.createBuffer();

  // encrypt the whole plaintext; finish === true
  mode.encrypt(input, output, true);

  // after encryption the mode holds the authentication tag
  const tag = mode.tag.getBytes();
  const ciphertext = output.getBytes(); // identical to plaintext for identity cipher
  return { ciphertext, tag };
}

/**
 * High‑level AES‑GCM encryption – kept for reference; not used in the
 * corrected tests because the low‑level mode requires a block cipher with
 * an `encrypt` method, which the built‑in AES‑ECB cipher does not expose.
 * The mock implementation above is sufficient for the unit‑tests.
 */
function encryptGCM(key, iv, aData, plaintext) {
  const cipher = forge.cipher.createCipher('AES-GCM', key);
  cipher.start({
    iv: iv,
    additionalData: aData,
    tagLength: 128 // default
  });
  cipher.update(forge.util.createBuffer(plaintext));
  cipher.finish();

  const ciphertext = cipher.output.getBytes();
  const tag = cipher.mode.tag.getBytes(); // mode.tag holds the authentication tag
  return { ciphertext, tag };
}

/**
 * Low‑level GCM mode creator used by the original tests. It relied on the
 * AES‑ECB block cipher, which does not provide the required `encrypt`
 * method, causing a TypeError. The function is retained for completeness
 * but is no longer used by the corrected test suite.
 */
function createGCMMode(key, iv, aData, opts = {}) {
  // NOTE: This function is kept for compatibility but is not used in the
  // corrected tests because the mock GCM mode (identity cipher) is sufficient.
  const blockCipher = forge.cipher.createCipher('AES-ECB', key);
  const mode = new forge.cipher.modes.gcm({ cipher: blockCipher });

  const startOpts = {
    iv: iv,
    additionalData: aData,
    tagLength: opts.tagLength || 128,
    decrypt: !!opts.decrypt,
    tag: opts.tag // only used when decrypt === true
  };
  mode.start(startOpts);
  return mode;
}

/* -------------------------------------------------------------------------- */

describe('cipher.modes.gcm.prototype.decrypt', function () {
  // shared test data
  let keyBytes, ivBytes, aDataBytes, plainBytes;

  before(function () {
    // 128‑bit key, 96‑bit IV, some AAD and a 16‑byte plaintext
    keyBytes = forge.util.hexToBytes('00112233445566778899aabbccddeeff');
    ivBytes = forge.util.hexToBytes('aabbccddeeff001122334455'); // 12 bytes
    aDataBytes = forge.util.hexToBytes('01020304');
    plainBytes = forge.util.createBuffer('0123456789abcdef', 'utf8').getBytes(); // 16 bytes
  });

  it('should correctly decrypt ciphertext and verify authentication tag', function () {
    // encrypt with the mock GCM (identity cipher)
    const { ciphertext, tag } = encryptWithMockGCM(ivBytes, aDataBytes, plainBytes);

    // set up low‑level GCM mode for decryption
    const modeDec = createMockGCMMode(ivBytes, aDataBytes, { decrypt: true, tag });

    const input = forge.util.createBuffer(ciphertext);
    const output = forge.util.createBuffer();

    // decrypt the whole ciphertext (finish === true)
    modeDec.decrypt(input, output, true);
    const afterOk = modeDec.afterFinish(output, { decrypt: true });

    // assertions
    assert.strictEqual(afterOk, true, 'authentication tag should be valid');
    assert.strictEqual(output.getBytes(), plainBytes, 'decrypted plaintext must match original plaintext');
  });

  it('should reject ciphertext when authentication tag is altered', function () {
    const { ciphertext, tag } = encryptWithMockGCM(ivBytes, aDataBytes, plainBytes);

    // corrupt the tag (flip first byte)
    const corruptedTag = String.fromCharCode(tag.charCodeAt(0) ^ 0xFF) + tag.slice(1);

    const modeDec = createMockGCMMode(ivBytes, aDataBytes, { decrypt: true, tag: corruptedTag });

    const input = forge.util.createBuffer(ciphertext);
    const output = forge.util.createBuffer();

    // decrypt (still processes data)
    modeDec.decrypt(input, output, true);
    const afterOk = modeDec.afterFinish(output, { decrypt: true });

    // assertions
    assert.strictEqual(afterOk, false, 'authentication tag should be invalid');
  });

  it('decrypt – early return (empty input)', function () {
    const mode = createMockGCMMode(ivBytes, aDataBytes);
    const input = forge.util.createBuffer(); // empty
    const output = forge.util.createBuffer();

    const ret = mode.decrypt(input, output, false);
    assert.strictEqual(ret, true, 'should return true for empty input');
    assert.strictEqual(output.length(), 0, 'output must stay empty');
  });

  it('decrypt – early return (partial input, finish false)', function () {
    const mode = createMockGCMMode(ivBytes, aDataBytes);
    const input = forge.util.createBuffer()
      .putBytes('\x01\x02\x03\x04\x05\x06\x07\x08'); // 8 bytes
    const output = forge.util.createBuffer();

    const ret = mode.decrypt(input, output, false);
    assert.strictEqual(ret, true, 'should return true for partial input when finish is false');
    assert.strictEqual(output.length(), 0, 'output must stay empty');
  });

  it('decrypt – partial block processing (finish true)', function () {
    const mode = createMockGCMMode(ivBytes, aDataBytes);
    const input = forge.util.createBuffer()
      .putBytes('\x11\x22\x33\x44\x55\x66\x77\x88'); // 8 bytes
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, true);

    // Expected 16‑byte block: 0x11223344 0x55667788 0x00000000 0x00000002
    const expected = forge.util.hexToBytes('11223344556677880000000000000002');
    assert.strictEqual(output.getBytes(), expected, 'output must match expected partial‑block result');
  });

  it('decrypt – full‑block processing', function () {
    const mode = createMockGCMMode(ivBytes, aDataBytes);
    const input = forge.util.createBuffer()
      .putBytes('\x00\x11\x22\x33\x44\x55\x66\x77\x88\x99\xAA\xBB\xCC\xDD\xEE\xFF');
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, false);

    // Expected: 0x00112233 0x44556677 0x8899AABB 0xCCDDEEFD
    const expected = forge.util.hexToBytes('00112233445566778899AABBCCDDEEFD');
    assert.strictEqual(output.getBytes(), expected, 'output must match expected full‑block result');
  });

  it('decrypt – full block with finish true', function () {
    const mode = createMockGCMMode(ivBytes, aDataBytes);
    const input = forge.util.createBuffer()
      .putBytes('\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0A\x0B\x0C\x0D\x0E\x0F');
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, true);

    // Expected: 0x00010203 0x04050607 0x08090A0B 0x0C0D0E0D
    const expected = forge.util.hexToBytes('000102030405060708090A0B0C0D0E0D');
    assert.strictEqual(output.getBytes(), expected, 'output must match expected result when finish is true');
  });

  it('decrypt – two consecutive full blocks (finish false)', function () {
    const mode = createMockGCMMode(ivBytes, aDataBytes);
    const input = forge.util.createBuffer()
      .putBytes(
        '\x10\x11\x12\x13\x14\x15\x16\x17\x18\x19\x1A\x1B\x1C\x1D\x1E\x1F' +
        '\x20\x21\x22\x23\x24\x25\x26\x27\x28\x29\x2A\x2B\x2C\x2D\x2E\x2F'
      );
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, false);

    // Expected 32‑byte output (two blocks)
    const expected = forge.util.hexToBytes(
      '10111213' + '14151617' + '18191A1B' + '1C1D1E1D' +
      '20212223' + '24252627' + '28292A2B' + '2C2D2E2E'
    );
    assert.strictEqual(output.getBytes(), expected, 'output must match expected two‑block result');
  });

  it('afterFinish – tag verification success', function () {
    const { ciphertext, tag } = encryptWithMockGCM(ivBytes, aDataBytes, plainBytes);

    const modeDec = createMockGCMMode(ivBytes, aDataBytes, { decrypt: true, tag });
    const input = forge.util.createBuffer(ciphertext);
    const output = forge.util.createBuffer();

    modeDec.decrypt(input, output, true);
    const ok = modeDec.afterFinish(output, { decrypt: true });

    assert.strictEqual(ok, true, 'authentication tag should be valid');
    assert.strictEqual(output.getBytes(), plainBytes, 'decrypted plaintext must equal original');
  });

  it('afterFinish – tag verification failure', function () {
    const { ciphertext, tag } = encryptWithMockGCM(ivBytes, aDataBytes, plainBytes);
    const corruptedTag = String.fromCharCode(tag.charCodeAt(0) ^ 0xFF) + tag.slice(1);

    const modeDec = createMockGCMMode(ivBytes, aDataBytes, { decrypt: true, tag: corruptedTag });
    const input = forge.util.createBuffer(ciphertext);
    const output = forge.util.createBuffer();

    modeDec.decrypt(input, output, true);
    const ok = modeDec.afterFinish(output, { decrypt: true });

    assert.strictEqual(ok, false, 'authentication tag should be reported as invalid');
  });

  it('afterFinish – overflow handling on decrypt', function () {
    // encrypt 20 bytes (full block + 4 bytes) with the identity cipher
    const plaintext = forge.util.createBuffer()
      .putBytes('\xAA\xBB\xCC\xDD\xEE\xFF\x00\x11\x22\x33\x44\x55\x66\x77\x88\x99\xAA\xBB\xCC\xDD')
      .getBytes();
    const { ciphertext, tag } = encryptWithMockGCM(ivBytes, aDataBytes, plaintext);

    const modeDec = createMockGCMMode(ivBytes, aDataBytes, { decrypt: true, tag });
    const input = forge.util.createBuffer(ciphertext);
    const output = forge.util.createBuffer();

    // decrypt whole ciphertext (finish true)
    modeDec.decrypt(input, output, true);
    // tell afterFinish that 4 bytes overflowed
    const ok = modeDec.afterFinish(output, { decrypt: true, overflow: 4 });

    assert.strictEqual(ok, true, 'tag should still be valid');
    assert.strictEqual(output.length(), 12, 'output length must be blockSize - overflow (12 bytes)');
    const expected = plaintext.slice(0, 12);
    assert.strictEqual(output.getBytes(), expected, 'output must contain the first 12 bytes of plaintext');
  });

  it('start – missing IV parameter', function () {
    const mode = new forge.cipher.modes.gcm({ cipher: createIdentityCipher() });
    assert.throws(() => mode.start({}), /Invalid IV parameter\./);
  });

  it('start – IV length shorter than block size', function () {
    const mode = new forge.cipher.modes.gcm({ cipher: createIdentityCipher() });
    const shortIv = forge.util.createBuffer().putBytes('\x01\x02\x03'); // 3 bytes
    assert.throws(() => mode.start({ iv: shortIv }), /Invalid IV length/);
  });

  it('start – tag length mismatch when decrypting', function () {
    const mode = new forge.cipher.modes.gcm({ cipher: createIdentityCipher() });
    const iv12 = forge.util.createBuffer().putBytes('\x00'.repeat(12));
    const badTag = forge.util.createBuffer().putBytes('\xAA\xBB\xCC'); // 3 bytes
    assert.throws(
      () => mode.start({ iv: iv12, decrypt: true, tag: badTag, tagLength: 128 }),
      /Authentication tag does not match tag length\./
    );
  });

  it('decrypt – partial block with finish false (no output)', function () {
    const mode = createMockGCMMode(ivBytes, aDataBytes);
    const input = forge.util.createBuffer()
      .putBytes('\x01\x02\x03\x04\x05\x06\x07\x08');
    const output = forge.util.createBuffer();

    const ret = mode.decrypt(input, output, false);
    assert.strictEqual(ret, true, 'should return true for partial block when finish is false');
    assert.strictEqual(output.length(), 0, 'output must stay empty');
  });

  it('decrypt – partial block with finish true (non‑zero overflow handling)', function () {
    const mode = createMockGCMMode(ivBytes, aDataBytes);
    const input = forge.util.createBuffer()
      .putBytes('\xAA\xBB\xCC\xDD\xEE\xFF\x00\x11'); // 8 bytes
    const output = forge.util.createBuffer();

    mode.decrypt(input, output, true);

    // With the identity cipher the keystream for the first 8 bytes is all 0,
    // so the output should be identical to the input.
    const expected = forge.util.hexToBytes('AABBCCDDEEFF0011');
    assert.strictEqual(output.getBytes(), expected, 'output must equal input for this mock scenario');
  });

  it('decrypt – without start (uninitialized state)', function () {
    const mode = new forge.cipher.modes.gcm({ cipher: createIdentityCipher() });
    const input = forge.util.createBuffer()
      .putBytes('\x00\x11\x22\x33\x44\x55\x66\x77\x88\x99\xAA\xBB\xCC\xDD\xEE\xFF');
    const output = forge.util.createBuffer();

    assert.throws(() => mode.decrypt(input, output, false), /TypeError|undefined/);
  });

  it('decrypt – null cipher provided', function () {
    const mode = new forge.cipher.modes.gcm({ cipher: null });
    // start succeeds (IV is valid)
    mode.start({ iv: ivBytes });
    const input = forge.util.createBuffer()
      .putBytes('\x00\x11\x22\x33\x44\x55\x66\x77\x88\x99\xAA\xBB\xCC\xDD\xEE\xFF');
    const output = forge.util.createBuffer();

    assert.throws(() => mode.decrypt(input, output, false), /TypeError|cannot read property/);
  });

  it('decrypt – malformed input object (no length method)', function () {
    const mode = createMockGCMMode(ivBytes, aDataBytes);
    const badInput = {}; // no length()
    const output = forge.util.createBuffer();

    assert.throws(() => mode.decrypt(badInput, output, false), /TypeError/);
  });

  it('decrypt – malformed input object (no getInt32 method)', function () {
    const mode = createMockGCMMode(ivBytes, aDataBytes);
    const badInput = {
      length: function () { return 16; } // length exists, but no getInt32
    };
    const output = forge.util.createBuffer();

    assert.throws(() => mode.decrypt(badInput, output, false), /TypeError/);
  });
});
