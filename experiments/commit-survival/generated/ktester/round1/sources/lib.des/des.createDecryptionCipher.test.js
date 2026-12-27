/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('des.createDecryptionCipher', function () {
  // shared variables
  let key8;        // 8‑byte DES key
  let key24;       // 24‑byte 3DES key
  let ivBytes;    // raw IV string (8 bytes)
  let plaintext;  // string to encrypt/decrypt
  let outBuf;      // reusable output buffer for legacy start signature

  // helper to encrypt using the modern API
  function encryptWithCipher(key, mode, text) {
    const algorithm = `DES-${mode.toUpperCase()}`;
    const cipher = forge.cipher.createCipher(algorithm, key);
    // ECB does not use an IV
    if (mode.toUpperCase() !== 'ECB') {
      cipher.start({ iv: forge.util.createBuffer(ivBytes) });
    } else {
      cipher.start();
    }
    cipher.update(forge.util.createBuffer(text));
    cipher.finish();
    return cipher.output.getBytes();
  }

  before(function () {
    // initialise once for the whole suite
    key8 = '12345678';                     // 8‑byte key
    key24 = '123456789012345678901234';   // 24‑byte key (3DES)
    ivBytes = 'abcdefgh';                 // 8‑byte IV
    plaintext = 'The quick brown fox jumps over the lazy dog';
    outBuf = forge.util.createBuffer();   // empty buffer for legacy start()
  });

  after(function () {
    // clean up references
    key8 = null;
    key24 = null;
    ivBytes = null;
    plaintext = null;
    outBuf = null;
  });

  it('should decrypt data encrypted with the matching encryption cipher (CBC mode)', function () {
    // ----- encrypt -----
    const ivEnc = forge.util.createBuffer(ivBytes);
    const encryptCipher = forge.des.startEncrypting(key8, ivEnc, null, 'CBC');
    encryptCipher.update(forge.util.createBuffer(plaintext));
    const finishedEnc = encryptCipher.finish();
    assert.strictEqual(finishedEnc, true, 'encryption should finish successfully');

    const encrypted = encryptCipher.output.getBytes();

    // ----- decrypt -----
    const decryptCipher = forge.des.createDecryptionCipher(key8, 'CBC');
    const ivDec = forge.util.createBuffer(ivBytes);
    decryptCipher.start(ivDec);
    decryptCipher.update(forge.util.createBuffer(encrypted));
    const finishedDec = decryptCipher.finish();
    assert.strictEqual(finishedDec, true, 'decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'decrypted text should match original plaintext');
  });

  it('should default to CBC mode when mode is omitted and IV is provided via start()', function () {
    // encrypt using the modern API for clarity
    const encrypted = encryptWithCipher(key8, 'CBC', plaintext);

    // decrypt using the deprecated createDecryptionCipher without specifying mode
    const decryptCipher = forge.des.createDecryptionCipher(key8);
    const iv = forge.util.createBuffer(ivBytes);
    decryptCipher.start(iv);
    decryptCipher.update(forge.util.createBuffer(encrypted));
    decryptCipher.finish();
    const decrypted = decryptCipher.output.getBytes();

    assert.strictEqual(decrypted, plaintext,
      'decrypted text should match original plaintext when mode omitted');
  });

  it('defaults to CBC mode when mode is omitted', function () {
    const dec = forge.des.createDecryptionCipher(key8); // mode omitted

    const encrypted = encryptWithCipher(key8, 'CBC', plaintext);
    const iv = forge.util.createBuffer(ivBytes);
    dec.start(iv);
    dec.update(forge.util.createBuffer(encrypted));
    const ok = dec.finish();
    assert.strictEqual(ok, true, 'decryption should finish successfully');
    const decrypted = dec.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'decrypted text must match original');
  });

  it('upper‑cases a lower‑case mode string (ECB)', function () {
    const dec = forge.des.createDecryptionCipher(key8, 'ecb');

    // ECB does not use an IV
    dec.start(null);
    const encrypted = encryptWithCipher(key8, 'ECB', plaintext);
    dec.update(forge.util.createBuffer(encrypted));
    const ok = dec.finish();
    assert.strictEqual(ok, true);
    const decrypted = dec.output.getBytes();
    assert.strictEqual(decrypted, plaintext);
  });

  it('throws an error when an unsupported mode string is supplied', function () {
    // createDecryptionCipher should throw for an unknown mode
    assert.throws(
      () => forge.des.createDecryptionCipher(key8, 'CuStOm'),
      /Unsupported algorithm: DES-CUSTOM/
    );
  });

  it('accepts a 24‑byte key and forwards IV and optional output buffer', function () {
    const dec = forge.des.createDecryptionCipher(key24, 'cbc');

    const iv = forge.util.createBuffer(ivBytes);
    dec.start(iv, outBuf);
    assert.strictEqual(dec.output, outBuf, 'output buffer should be forwarded');

    const encrypted = encryptWithCipher(key24, 'CBC', plaintext);
    dec.update(forge.util.createBuffer(encrypted));
    const ok = dec.finish();
    assert.strictEqual(ok, true);
    const decrypted = dec.output.getBytes();
    assert.strictEqual(decrypted, plaintext);
  });

  it('legacy start(iv, outputBuffer) forwards the buffer to underlying cipher', function () {
    const dec = forge.des.createDecryptionCipher(key8, 'cbc');
    const customOut = forge.util.createBuffer();
    const iv = forge.util.createBuffer(ivBytes);
    dec.start(iv, customOut);
    assert.strictEqual(dec.output, customOut, 'output buffer should be set on the cipher');

    const encrypted = encryptWithCipher(key8, 'CBC', plaintext);
    dec.update(forge.util.createBuffer(encrypted));
    const ok = dec.finish();
    assert.strictEqual(ok, true);
    const decrypted = dec.output.getBytes();
    assert.strictEqual(decrypted, plaintext);
  });

  it('throws TypeError when mode is a number', function () {
    assert.throws(
      () => forge.des.createDecryptionCipher(key8, 123),
      TypeError
    );
  });

  it('throws TypeError when mode is an object without toUpperCase', function () {
    assert.throws(
      () => forge.des.createDecryptionCipher(key8, {}),
      TypeError
    );
  });

  it('throws an Error for an unsupported mode (XYZ)', function () {
    // creation itself should throw for an unknown mode
    assert.throws(
      () => forge.des.createDecryptionCipher(key8, 'XYZ'),
      /Unsupported algorithm: DES-XYZ/
    );
  });

  it('does not throw for an invalid key length (5 bytes) but decryption fails gracefully', function () {
    const shortKey = '12345'; // 5‑byte string
    const dec = forge.des.createDecryptionCipher(shortKey, null);
    const iv = forge.util.createBuffer(ivBytes);
    // start should not throw; decryption will simply not succeed
    assert.doesNotThrow(() => dec.start(iv));
    // attempt decryption – finish should succeed (no data) but output should be empty
    dec.update(forge.util.createBuffer('')); // empty data
    const ok = dec.finish();
    assert.strictEqual(ok, true, 'finish should succeed even with short key and empty data');
    const decrypted = dec.output.getBytes();
    assert.strictEqual(decrypted, '', 'output should be empty when no data is processed');
  });

  it('throws TypeError when the key is null', function () {
    assert.throws(
      () => forge.des.createDecryptionCipher(null, 'cbc'),
      TypeError
    );
  });

  it('handles an empty mode string without throwing at creation', function () {
    const dec = forge.des.createDecryptionCipher(key8, '');
    // start should not throw; finish will fail because algorithm is invalid
    const iv = forge.util.createBuffer(ivBytes);
    assert.doesNotThrow(() => dec.start(iv));
    dec.update(forge.util.createBuffer(''));
    const ok = dec.finish();
    assert.strictEqual(ok, false, 'decryption should not finish successfully with empty mode');
  });
});
