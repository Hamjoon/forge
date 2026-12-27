const assert = require('assert');
const forge = require('node-forge');

describe('des.startEncrypting', function () {
  let keyBytes, ivBytes, plaintext;

  before(function () {
    // Convert known hex values to binary strings (byte buffers)
    keyBytes = forge.util.hexToBytes('0123456789ABCDEF'); // 8‑byte DES key
    ivBytes = forge.util.hexToBytes('1234567890ABCDEF'); // 8‑byte IV
    // Plaintext as a simple string; buffers will be created per test.
    plaintext = 'TestMessage1234'; // 16‑byte plaintext (two DES blocks)
  });

  beforeEach(function () {
    // Create a fresh buffer for each test so that updates do not affect others.
    this.plain = forge.util.createBuffer(plaintext);
  });

  it('should encrypt using CBC mode and match the modern API output', function () {
    // Use the deprecated startEncrypting helper
    const cipher = forge.des.startEncrypting(keyBytes, ivBytes);
    cipher.update(this.plain);
    const finished = cipher.finish();
    assert.strictEqual(finished, true, 'Cipher should finish successfully');
    const encrypted = cipher.output.getBytes();

    // Encrypt the same data with the recommended API for comparison
    const refCipher = forge.cipher.createCipher('DES-CBC', keyBytes);
    refCipher.start({ iv: ivBytes });
    const refPlain = forge.util.createBuffer(plaintext);
    refCipher.update(refPlain);
    const refFinished = refCipher.finish();
    assert.strictEqual(refFinished, true, 'Reference cipher should finish successfully');
    const expected = refCipher.output.getBytes();

    assert.strictEqual(
      encrypted,
      expected,
      'Encrypted output from startEncrypting must match the modern API output'
    );
  });

  it('should default to ECB mode when iv is null', function () {
    // Use the helper with a null IV – should fall back to ECB
    const cipher = forge.des.startEncrypting(keyBytes, null);
    cipher.update(this.plain);
    const finished = cipher.finish();
    assert.strictEqual(finished, true, 'Cipher should finish successfully');
    const encrypted = cipher.output.getBytes();

    // Reference encryption using explicit ECB mode
    const refCipher = forge.cipher.createCipher('DES-ECB', keyBytes);
    refCipher.start(); // no IV for ECB
    const refPlain = forge.util.createBuffer(plaintext);
    refCipher.update(refPlain);
    const refFinished = refCipher.finish();
    assert.strictEqual(refFinished, true, 'Reference ECB cipher should finish successfully');
    const expected = refCipher.output.getBytes();

    assert.strictEqual(
      encrypted,
      expected,
      'Encrypted output with null IV must match ECB encryption'
    );
  });

  it('should honour a custom mode argument (e.g., CTR)', function () {
    // Use CTR mode via the helper
    const cipher = forge.des.startEncrypting(keyBytes, ivBytes, null, 'CTR');
    cipher.update(this.plain);
    const finished = cipher.finish();
    assert.strictEqual(finished, true, 'Cipher should finish successfully');
    const encrypted = cipher.output.getBytes();

    // Reference encryption using the modern API with CTR
    const refCipher = forge.cipher.createCipher('DES-CTR', keyBytes);
    refCipher.start({ iv: ivBytes });
    const refPlain = forge.util.createBuffer(plaintext);
    refCipher.update(refPlain);
    const refFinished = refCipher.finish();
    assert.strictEqual(refFinished, true, 'Reference CTR cipher should finish successfully');
    const expected = refCipher.output.getBytes();

    assert.strictEqual(
      encrypted,
      expected,
      'Encrypted output with explicit mode must match the modern API output'
    );
  });
});
