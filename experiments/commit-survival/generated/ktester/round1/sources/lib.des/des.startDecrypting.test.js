const assert = require('assert');
const node_forge = require('node-forge');

// Helper to create a ByteBuffer from a hex string.
function hexBuffer(hex) {
  return node_forge.util.createBuffer(node_forge.util.hexToBytes(hex));
}

describe('des.startDecrypting', function () {
  // shared variables
  let key, iv, plaintext;

  before(function () {
    // 8‑byte (64‑bit) key for single‑DES (hex string → bytes)
    key = hexBuffer('0123456789ABCDEF');
    // sample data (multiple of block size, 16 bytes)
    plaintext = 'HelloWorld123456';
  });

  it('should correctly decrypt data encrypted with startEncrypting (CBC mode)', function () {
    // ----- encrypt -----
    const encryptIv = hexBuffer('1234567890ABCDEF'); // fresh IV for encryption
    const encryptCipher = node_forge.des.startEncrypting(key, encryptIv);
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const okEnc = encryptCipher.finish();
    assert.ok(okEnc, 'encryption should finish successfully');

    const encryptedBytes = encryptCipher.output.getBytes();

    // ----- decrypt -----
    const decryptIv = hexBuffer('1234567890ABCDEF'); // fresh IV for decryption
    const decryptCipher = node_forge.des.startDecrypting(key, decryptIv);
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const okDec = decryptCipher.finish();
    assert.ok(okDec, 'decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();

    // ----- verify -----
    assert.strictEqual(decrypted, plaintext, 'decrypted text must match original plaintext');
  });

  it('should correctly decrypt data encrypted with startEncrypting (ECB mode)', function () {
    // ECB uses no IV – pass null
    const encryptCipher = node_forge.des.startEncrypting(key, null, null, 'ECB');
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const okEnc = encryptCipher.finish();
    assert.ok(okEnc, 'encryption should finish successfully');

    const encryptedBytes = encryptCipher.output.getBytes();

    const decryptCipher = node_forge.des.startDecrypting(key, null, null, 'ECB');
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const okDec = decryptCipher.finish();
    assert.ok(okDec, 'decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();

    assert.strictEqual(decrypted, plaintext, 'decrypted text must match original plaintext');
  });

  it('should expose an output buffer when a custom output buffer is supplied', function () {
    // Provide our own output buffer for decryption
    const customOut = node_forge.util.createBuffer();
    const ivForTest = hexBuffer('1234567890ABCDEF'); // fresh IV for decryption
    const decryptCipher = node_forge.des.startDecrypting(key, ivForTest, customOut);
    // encrypt something first
    const encryptIv = hexBuffer('1234567890ABCDEF'); // fresh IV for encryption
    const encryptCipher = node_forge.des.startEncrypting(key, encryptIv);
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    encryptCipher.finish();

    // feed encrypted data into the decryptor
    decryptCipher.update(node_forge.util.createBuffer(encryptCipher.output.getBytes()));
    decryptCipher.finish();

    // the custom output buffer should now contain the plaintext
    assert.strictEqual(customOut.getBytes(), plaintext, 'custom output buffer should contain decrypted data');
  });

  it('When an explicit output ByteBuffer is supplied, it must be forwarded via options.output', function () {
    const captured = {};

    // Stub the underlying cipher factory to capture arguments.
    node_forge.cipher.createDecipher = function (algorithm, key) {
      captured.algorithm = algorithm;
      captured.key = key;
      return {
        start: function (options) {
          captured.iv = options.iv;
          captured.output = options.output;
        }
      };
    };

    const keyBuf = hexBuffer('0123456789ABCDEF');
    const iv = null;
    const customOut = hexBuffer('DEADBEEF'); // explicit output buffer

    // No explicit mode argument – startDecrypting should default to ECB when iv is null.
    node_forge.des.startDecrypting(keyBuf, iv, customOut);

    // Verify that the algorithm defaults to ECB.
    assert.strictEqual(
      captured.algorithm,
      'DES-ECB',
      'algorithm should be DES-ECB when iv is null and mode omitted'
    );

    // IV should be null.
    assert.strictEqual(captured.iv, null, 'IV should be null');

    // Output buffer should be the exact instance we passed.
    assert.strictEqual(
      captured.output,
      customOut,
      'output option should be the custom ByteBuffer supplied'
    );

    // Additionally, ensure the contents of the buffer are unchanged.
    const outHex = node_forge.util.bytesToHex(captured.output.getBytes());
    assert.strictEqual(outHex, 'DEADBEEF', 'custom output buffer contents should match');
  });
});
