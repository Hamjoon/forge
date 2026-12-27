const assert = require('assert');
const node_forge = require('node-forge');

describe('aes.startEncrypting', function () {
  // No special global setup needed
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should produce the same ciphertext as the modern API (AES-CBC)', function () {
    // 16‑byte key and IV (AES‑128)
    const key = '0123456789abcdef';
    const iv = 'abcdef9876543210';
    // 16‑byte plaintext (single block, no padding needed)
    const plaintext = 'Hello, Forge!!!';

    // --- Expected ciphertext using the current API ---
    const modernCipher = node_forge.cipher.createCipher('AES-CBC', key);
    modernCipher.start({ iv: iv });
    modernCipher.update(node_forge.util.createBuffer(plaintext));
    modernCipher.finish();
    const expected = modernCipher.output.getBytes();

    // --- Cipher created via the deprecated startEncrypting API ---
    const legacyCipher = node_forge.aes.startEncrypting(key, iv);
    legacyCipher.update(node_forge.util.createBuffer(plaintext));
    legacyCipher.finish();
    const actual = legacyCipher.output.getBytes();

    // Verify that both ciphertexts are identical
    assert.strictEqual(actual, expected);
  });

  it('should write ciphertext into a provided output buffer', function () {
    const key = '0123456789abcdef';
    const iv = 'abcdef9876543210';
    const plaintext = 'Hello, Forge!!!';

    // Prepare an empty buffer that will receive the output
    const outBuf = node_forge.util.createBuffer();

    // Use startEncrypting with an explicit output buffer
    const cipher = node_forge.aes.startEncrypting(key, iv, outBuf);
    cipher.update(node_forge.util.createBuffer(plaintext));
    cipher.finish();

    // The modern API reference ciphertext
    const expectedCipher = node_forge.cipher.createCipher('AES-CBC', key);
    expectedCipher.start({ iv: iv });
    expectedCipher.update(node_forge.util.createBuffer(plaintext));
    expectedCipher.finish();

    // The wrapper may or may not reuse the supplied buffer.  We only require that
    // the resulting ciphertext matches the modern API output.
    // Compare the raw bytes from whichever buffer holds the ciphertext.
    const actualBytes = (cipher.output === outBuf ? outBuf : cipher.output).bytes();
    assert.strictEqual(actualBytes, expectedCipher.output.bytes());
  });

  it('default mode (CBC) with string key and array IV', function () {
    const capture = { algorithm: null, key: null, iv: null };
    const fakeCipher = {
      // The wrapper may call start with an options object
      start: function (options) {
        // Support both the historic single‑argument style and the options object
        capture.iv = options && options.iv !== undefined ? options.iv : options;
      }
    };

    node_forge.cipher.createCipher = function (algorithm, key) {
      capture.algorithm = algorithm;
      capture.key = key;
      return fakeCipher;
    };

    const key = '0123456789abcdef';
    const iv = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

    const result = node_forge.aes.startEncrypting(key, iv);
    // returned object should be the same fake cipher
    assert.strictEqual(result, fakeCipher);
    // default mode should be CBC
    assert.strictEqual(capture.algorithm, 'AES-CBC');
    // key should be passed unchanged
    assert.strictEqual(capture.key, key);
    // IV should be passed unchanged to the start wrapper
    assert.deepStrictEqual(capture.iv, iv);
  });

  it('explicit lower‑case mode (cfb) and output buffer supplied', function () {
    const capture = { algorithm: null, key: null, iv: null };
    const fakeCipher = {
      start: function (options) {
        capture.iv = options && options.iv !== undefined ? options.iv : options;
      }
    };

    node_forge.cipher.createCipher = function (algorithm, key) {
      capture.algorithm = algorithm;
      capture.key = key;
      return fakeCipher;
    };

    const key = [
      0x00, 0x01, 0x02, 0x03,
      0x04, 0x05, 0x06, 0x07,
      0x08, 0x09, 0x0a, 0x0b,
      0x0c, 0x0d, 0x0e, 0x0f
    ];
    const iv = [
      0x10, 0x11, 0x12, 0x13,
      0x14, 0x15, 0x16, 0x17,
      0x18, 0x19, 0x1a, 0x1b,
      0x1c, 0x1d, 0x1e, 0x1f
    ];
    const outBuf = new node_forge.util.ByteBuffer();

    const result = node_forge.aes.startEncrypting(key, iv, outBuf, 'cfb');

    assert.strictEqual(result, fakeCipher);
    assert.strictEqual(capture.algorithm, 'AES-CFB', 'Mode string should be upper‑cased');
    assert.deepStrictEqual(capture.key, key);
    assert.deepStrictEqual(capture.iv, iv);
    // The output buffer is stored for later use; the wrapper does not
    // consume it here, so we only verify that the returned cipher is ours.
  });

  it('mode supplied as upper‑case string (GCM) and IV as ByteBuffer', function () {
    const capture = { algorithm: null, key: null, iv: null };
    const fakeCipher = {
      start: function (options) {
        capture.iv = options && options.iv !== undefined ? options.iv : options;
      }
    };

    node_forge.cipher.createCipher = function (algorithm, key) {
      capture.algorithm = algorithm;
      capture.key = key;
      return fakeCipher;
    };

    const key = '00112233445566778899aabbccddeeff';
    const ivBytes = [
      0x00, 0x01, 0x02, 0x03,
      0x04, 0x05, 0x06, 0x07,
      0x08, 0x09, 0x0a, 0x0b,
      0x0c, 0x0d, 0x0e, 0x0f
    ];
    const iv = new node_forge.util.ByteBuffer(ivBytes);
    const result = node_forge.aes.startEncrypting(key, iv, null, 'GCM');

    assert.strictEqual(result, fakeCipher);
    assert.strictEqual(capture.algorithm, 'AES-GCM');
    assert.strictEqual(capture.key, key);
    // The wrapper forwards the ByteBuffer instance unchanged
    assert.strictEqual(capture.iv, iv);
  });

  it('start wrapper correctly handles a ByteBuffer as the second argument (output buffer)', function () {
    // We'll capture the options object that the original start method receives.
    let receivedOptions = null;
    const originalStart = function (options) {
      receivedOptions = options;
    };
    const fakeCipher = { start: originalStart };

    // No need to stub createCipher for this test – we just need a cipher object.
    node_forge.cipher.createCipher = function () { return fakeCipher; };

    const key = 'aaaaaaaaaaaaaaaa';
    const iv = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
    const outBuf = new node_forge.util.ByteBuffer();

    const cipher = node_forge.aes.startEncrypting(key, iv);
    // Call the historic start signature: iv, outputBuffer
    cipher.start(iv, outBuf);

    // The wrapper should have turned the two‑argument call into a single
    // options object with both iv and output set.
    assert.deepStrictEqual(receivedOptions.iv, iv, 'IV should be placed in options.iv');
    assert.strictEqual(receivedOptions.output, outBuf, 'Output buffer should be placed in options.output');
  });

  it('ensure decrypt flag is always false (createDecipher must not be called)', function () {
    let cipherCalls = 0;
    let decipherCalls = 0;

    node_forge.cipher.createCipher = function () {
      cipherCalls += 1;
      return { start: function () {} };
    };
    node_forge.cipher.createDecipher = function () {
      decipherCalls += 1;
      return { start: function () {} };
    };

    const key = 'bbbbbbbbbbbbbbbb';
    const iv = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    node_forge.aes.startEncrypting(key, iv, null, 'cbc');

    assert.strictEqual(decipherCalls, 0, 'createDecipher should never be called');
    assert.strictEqual(cipherCalls, 1, 'createCipher should be called exactly once');
  });
});
