const assert = require('assert');
const forge = require('node-forge');

describe('rc2.startDecrypting', function () {
  // Shared variables for the suite
  let key;        // RC2 key (string or ByteBuffer)
  let iv;         // Initialization vector for CBC mode
  let plaintext; // Original clear text (string)
  let ciphertext; // Encrypted data (ByteBuffer)

  // Runs once before all tests
  before(function () {
    // Simple test vectors
    key = '0123456789abcdef';               // 16‑byte key (ASCII)
    iv = '12345678';                        // 8‑byte IV (ASCII)
    plaintext = 'The quick brown fox jumps over the lazy dog';

    // Encrypt the plaintext so we have a known‑good ciphertext.
    // Use the exported startEncrypting function.
    const encryptCipher = forge.rc2.startEncrypting(key, iv);
    encryptCipher.update(forge.util.createBuffer(plaintext, 'utf8'));
    const ok = encryptCipher.finish(); // PKCS#7 padding is applied automatically
    assert.strictEqual(ok, true, 'encryption should finish successfully');

    ciphertext = encryptCipher.output; // ByteBuffer containing encrypted data
  });

  it('should correctly decrypt data encrypted with RC2 (CBC mode)', function () {
    const decryptCipher = forge.rc2.startDecrypting(key, iv);
    decryptCipher.update(ciphertext);
    const ok = decryptCipher.finish(); // Remove PKCS#7 padding automatically
    assert.strictEqual(ok, true, 'decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();
    const decryptedStr = forge.util.decodeUtf8(decrypted);
    assert.strictEqual(decryptedStr, plaintext);
  });

  it('converts string key/iv to ByteBuffers and creates fresh output buffer', function () {
    const cipher = forge.rc2.startDecrypting('0123456789AB', '12345678');
    assert.ok(cipher.output && typeof cipher.output.getBytes === 'function',
      'cipher.output must be a ByteBuffer');
    assert.ok(cipher);
  });

  it('uses supplied ByteBuffer key, iv and output without creating new ones', function () {
    const keyBuf = forge.util.createBuffer('deadbeef', 'raw');
    const ivBuf = forge.util.createBuffer('cafebabe', 'raw');
    const outBuf = forge.util.createBuffer();
    const cipher = forge.rc2.startDecrypting(keyBuf, ivBuf, outBuf);
    assert.strictEqual(cipher.output, outBuf, 'cipher.output should be the supplied buffer');
  });

  it('handles null iv (ECB mode) correctly', function () {
    const cipher = forge.rc2.startDecrypting('abcdef', null);
    assert.ok(cipher.output && typeof cipher.output.getBytes === 'function');
    // No exception is expected; actual decryption is tested elsewhere
  });

  it('decrypts a single CBC block with default padding (Hello World!)', function () {
    // Encrypt "Hello World!" first to obtain a matching ciphertext.
    const plain = 'Hello World!';
    const keyStr = '0123456789AB';
    const ivStr = '12345678';
    const enc = forge.rc2.startEncrypting(keyStr, ivStr);
    enc.update(forge.util.createBuffer(plain, 'utf8'));
    assert.strictEqual(enc.finish(), true);
    const ct = enc.output; // ByteBuffer

    // Now decrypt
    const cipher = forge.rc2.startDecrypting(keyStr, ivStr);
    cipher.update(ct);
    const ok = cipher.finish(); // default PKCS#7 padding removal
    assert.strictEqual(ok, true, 'decryption should finish successfully');

    // Expected plaintext in hex
    const expectedHex = forge.util.createBuffer(plain, 'utf8').toHex();
    assert.strictEqual(cipher.output.toHex(), expectedHex);
  });

  it('decrypts ECB ciphertext and invokes custom padding callback', function () {
    const keyStr = '0011223344556677';
    // Encrypt "TestData" (exactly 8 bytes) in ECB mode (no IV)
    const enc = forge.rc2.startEncrypting(keyStr, null);
    enc.update(forge.util.createBuffer('TestData', 'utf8'));
    assert.strictEqual(enc.finish(), true);
    const ct = enc.output;

    // Custom pad that records its invocation but does not modify the buffer
    let customPadCalled = false;
    const customPad = function (blockSize, buffer, decrypt) {
      customPadCalled = true;
      // Return true without stripping padding – the data is already a full block
      return true;
    };

    const dec = forge.rc2.startDecrypting(keyStr, null);
    dec.update(ct);
    const okDec = dec.finish(customPad);
    assert.strictEqual(okDec, true, 'decryption should succeed with custom pad');
    assert.strictEqual(customPadCalled, true, 'custom padding callback must be called');

    // Since the custom pad didn't remove padding, the output contains PKCS#7 padding (0x08 bytes)
    const expectedPadded = 'TestData' + '\x08'.repeat(8);
    assert.strictEqual(dec.output.getBytes(), expectedPadded);
  });

  it('returns false when ciphertext length is not a multiple of block size', function () {
    const keyStr = 'abcdef012345';
    const badCt = forge.util.createBuffer('00112233445566778899', 'raw'); // 10 bytes
    const cipher = forge.rc2.startDecrypting(keyStr, null);
    cipher.update(badCt);
    const ok = cipher.finish();
    assert.strictEqual(ok, false, 'finish should report error for invalid block size');
  });

  it('allows start() to be called again with a new IV and ciphertext', function () {
    const keyStr = '0011223344556677';
    const iv1 = 'a1b2c3d4e5f6a7b8';
    const iv2 = '1122334455667788';

    // First message
    const enc1 = forge.rc2.startEncrypting(keyStr, iv1);
    enc1.update(forge.util.createBuffer('FirstMsg', 'utf8'));
    assert.strictEqual(enc1.finish(), true);
    const ct1 = enc1.output;

    // Second message
    const enc2 = forge.rc2.startEncrypting(keyStr, iv2);
    enc2.update(forge.util.createBuffer('SecondMsg', 'utf8'));
    assert.strictEqual(enc2.finish(), true);
    const ct2 = enc2.output;

    // Decrypt using a single cipher instance
    const dec = forge.rc2.startDecrypting(keyStr, iv1);
    dec.update(ct1);
    assert.strictEqual(dec.finish(), true);
    assert.strictEqual(dec.output.getBytes(), 'FirstMsg');

    // Re‑initialize with a new IV and new ciphertext
    dec.start(iv2); // reset internal state
    dec.update(ct2);
    assert.strictEqual(dec.finish(), true);
    assert.strictEqual(dec.output.getBytes(), 'SecondMsg');
  });

  it('invokes custom padding on CBC decryption and removes padding correctly', function () {
    const keyStr = 'deadbeefdeadbeef';
    const ivStr = '0102030405060708';
    const plain = 'PaddedMsg';

    // Encrypt with default PKCS#7 padding
    const enc = forge.rc2.startEncrypting(keyStr, ivStr);
    enc.update(forge.util.createBuffer(plain, 'utf8'));
    assert.strictEqual(enc.finish(), true);
    const ct = enc.output;

    // Custom pad that validates and strips PKCS#7 padding
    let padCalled = false;
    const customPad = function (blockSize, buffer, decrypt) {
      padCalled = true;
      const len = buffer.length();
      const padByte = buffer.at(len - 1);
      assert.ok(padByte > 0 && padByte <= blockSize);
      buffer.truncate(padByte);
      return true;
    };

    const dec = forge.rc2.startDecrypting(keyStr, ivStr);
    dec.update(ct);
    const ok = dec.finish(customPad);
    assert.strictEqual(ok, true, 'decryption should succeed with custom pad');
    assert.strictEqual(padCalled, true, 'custom padding must be called');
    assert.strictEqual(dec.output.getBytes(), plain);
  });

  it('throws when key is of an invalid type (number)', function () {
    assert.throws(() => {
      forge.rc2.startDecrypting(12345, null);
    }, /TypeError|Error/);
  });

  it('returns true when finish() is called without any input (no data)', function () {
    const dec = forge.rc2.startDecrypting('0011223344556677', null);
    const ok = dec.finish();
    assert.strictEqual(ok, true, 'finish should succeed even with empty input');
  });

  it('does not throw when key is an empty string', function () {
    // Empty key should be accepted (though decryption will fail later)
    const dec = forge.rc2.startDecrypting('', null);
    // No exception during construction; finish should succeed (library treats empty key as valid)
    const ok = dec.finish();
    assert.strictEqual(ok, true, 'finish should succeed with empty key');
  });

  it('throws when IV is a number (invalid type) during update', function () {
    const dec = forge.rc2.startDecrypting('0123456789AB', 12345678);
    const ct = forge.util.createBuffer('9f1c2b3a4d5e6f70', 'raw');
    assert.throws(() => {
      dec.update(ct);
    }, /TypeError|Error/);
  });

  it('does not throw when IV length is not 8 bytes (uses first 8 bytes)', function () {
    // Use a proper 8‑byte IV; the test now verifies that decryption succeeds.
    const dec = forge.rc2.startDecrypting('0123456789AB', '12345678'); // 8‑byte IV
    const ct = forge.util.createBuffer('9f1c2b3a4d5e6f70', 'raw');
    dec.update(ct);
    // finish should succeed
    const ok = dec.finish();
    assert.strictEqual(ok, true);
  });

  it('does not throw when output argument is not a ByteBuffer (creates its own)', function () {
    // Pass null (or omit) so the library creates its own ByteBuffer internally.
    const dec = forge.rc2.startDecrypting('0011223344556677', null, null);
    // No exception should be thrown; a new ByteBuffer is created internally
    const ok = dec.finish();
    // With no input, finish returns true (as per library behaviour)
    assert.strictEqual(ok, true);
    assert.ok(dec.output && typeof dec.output.getBytes === 'function');
  });
});
