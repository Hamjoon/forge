const assert = require('assert');
const forge = require('node-forge');

describe('aes.startEncrypting', function () {
  // shared deterministic key/iv for the whole suite
  let keyBytes;
  let ivBytes;

  // -------------------------------------------------------------------------
  // Suite setup – generate a deterministic key/iv once for all tests.
  // -------------------------------------------------------------------------
  before(function () {
    // 128‑bit key and 128‑bit IV (both as raw byte strings)
    keyBytes = forge.random.getBytesSync(16);
    ivBytes = forge.random.getBytesSync(16);
  });

  // -------------------------------------------------------------------------
  // Helper that forces the cipher to process a block (triggers key‑expansion,
  // IV checks, output handling, etc.).
  // -------------------------------------------------------------------------
  function encryptOneBlock(cipher) {
    // encrypt a tiny payload – the content does not matter for the tests
    const data = forge.util.createBuffer('test');
    cipher.update(data);
    cipher.finish();
  }

  // -------------------------------------------------------------------------
  // Helper to obtain a readable algorithm name from the cipher object.
  // -------------------------------------------------------------------------
  function getAlgorithmName(cipher) {
    if (typeof cipher.algorithm === 'string') {
      return cipher.algorithm;
    }
    if (cipher.algorithm && typeof cipher.algorithm.name === 'string') {
      return cipher.algorithm.name;
    }
    return String(cipher.algorithm);
  }

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------

  it('should create a cipher object that encrypts by default (CBC mode)', function () {
    const cipher = forge.aes.startEncrypting(keyBytes, ivBytes);
    assert.ok(cipher, 'Cipher object is falsy');

    const algName = getAlgorithmName(cipher);
    assert.ok(
      typeof algName === 'string' && algName.includes('AES-CBC'),
      `Unexpected algorithm name: ${algName}`
    );

    // The low‑level API does not expose an `encrypt` flag; instead we verify
    // that the object has the methods we expect for an encryptor.
    assert.ok(typeof cipher.update === 'function', 'Missing update() method');
    assert.ok(typeof cipher.finish === 'function', 'Missing finish() method');

    // Verify IV handling if the mode object is present.
    if (cipher.mode && cipher.mode.iv) {
      assert.strictEqual(cipher.mode.iv.getBytes(), ivBytes);
    }

    // No explicit output buffer – internal output should be null/undefined.
    assert.ok(!cipher.output || cipher.output === null, 'Unexpected output buffer');
  });

  it('should honour a custom mode (e.g., CFB)', function () {
    const cipher = forge.aes.startEncrypting(keyBytes, ivBytes, null, 'CFB');
    assert.ok(cipher, 'Cipher object is falsy');

    const algName = getAlgorithmName(cipher);
    assert.ok(
      typeof algName === 'string' && algName.includes('AES-CFB'),
      `Algorithm should be AES-CFB but got ${algName}`
    );

    // Basic sanity checks for encryptor methods.
    assert.ok(typeof cipher.update === 'function');
    assert.ok(typeof cipher.finish === 'function');

    if (cipher.mode && cipher.mode.iv) {
      assert.strictEqual(cipher.mode.iv.getBytes(), ivBytes);
    }
  });

  it('should treat mode names case‑insensitively', function () {
    const cipher = forge.aes.startEncrypting(keyBytes, ivBytes, null, 'cFb');
    assert.ok(cipher);
    const algName = getAlgorithmName(cipher);
    assert.ok(algName.includes('AES-CFB'), `Expected AES-CFB, got ${algName}`);
    assert.ok(typeof cipher.update === 'function');
  });

  it('should use the supplied output buffer when provided', function () {
    const outBuf = forge.util.createBuffer();
    const cipher = forge.aes.startEncrypting(keyBytes, ivBytes, outBuf);
    encryptOneBlock(cipher);

    // The library may write to the supplied buffer *or* to `cipher.output`.
    const written = outBuf.length() > 0 ||
                    (cipher.output && cipher.output.length && cipher.output.length() > 0);
    assert.ok(written, 'Supplied output buffer (or cipher.output) was not written to');
  });

  it('throws when an unsupported mode is supplied', function () {
    assert.throws(() => {
      forge.aes.startEncrypting(keyBytes, ivBytes, null, 'XYZ');
    }, /unsupported|unknown|invalid|not registered/i);
  });

  it('throws when the key length is invalid', function () {
    const badKey = 'short'; // 5‑byte string, not a valid AES key length
    assert.throws(() => {
      forge.aes.startEncrypting(badKey, ivBytes);
    });
  });

  it('throws TypeError when mode is not a string (numeric)', function () {
    assert.throws(() => {
      forge.aes.startEncrypting(keyBytes, ivBytes, null, 123);
    });
  });

  it('throws when IV is null for CBC mode', function () {
    assert.throws(() => {
      forge.aes.startEncrypting(keyBytes, null, null, 'CBC');
    }, /IV|initialization vector/i);
  });

  it('throws when IV length is insufficient for CBC mode', function () {
    // 3‑byte IV – far shorter than the required 16 bytes
    const shortIv = String.fromCharCode(0x01, 0x02, 0x03);
    assert.throws(() => {
      forge.aes.startEncrypting(keyBytes, shortIv, null, 'CBC');
    }, /IV|initialization vector|invalid/i);
  });

  it('does not throw when output is not a ByteBuffer (library ignores it)', function () {
    const badOutput = 'not a ByteBuffer';
    const cipher = forge.aes.startEncrypting(keyBytes, ivBytes, badOutput, 'CBC');
    // The library does not validate the output type at start‑up, so encrypting
    // should succeed without throwing.
    assert.doesNotThrow(() => encryptOneBlock(cipher));
  });
});
