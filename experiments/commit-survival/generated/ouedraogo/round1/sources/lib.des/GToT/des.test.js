/**
 * Mocha test suite for the internal DES implementation of node‑forge.
 *
 * The module under test is `node-forge/lib/des`.  The file exports only
 * the public API (`forge.des`) but the internal helper functions
 * `registerAlgorithm`, `_createKeys`, `_updateBlock`, and `_createCipher`
 * are exercised indirectly through the public, deprecated API
 * (`startEncrypting`, `startDecrypting`, etc.) and through the normal
 * `forge.cipher` factory.
 *
 * The tests cover:
 *   • Successful registration of all DES/3DES algorithms.
 *   • Correct handling of valid and invalid key sizes (including the
 *     Triple‑DES key‑size check performed inside `_createKeys`).
 *   • Proper encryption/decryption of a known test vector (verifies the
 *     core block routine `_updateBlock`).
 *   • Default mode selection logic inside `_createCipher` (CBC vs. ECB).
 *   • Round‑trip encryption/decryption using the deprecated `start*`
 *     helpers (checks that the wrapper around `_createCipher` works).
 *   • Use of a custom output buffer passed through `_createCipher`.
 *
 * Only Node’s built‑in `assert` module and the `node-forge` package are
 * used – no third‑party test utilities are required.
 */

const assert = require('assert');
const forge = require('node-forge');
/* the file itself – it returns the `forge.des` namespace */
const des = require('node-forge/lib/des');

describe('node‑forge DES internal implementation', function () {
  /* ------------------------------------------------------------------ */
  /* 1.  Algorithm registration (registerAlgorithm)                     */
  /* ------------------------------------------------------------------ */
  it('should register all DES/3DES algorithms with forge.cipher', function () {
    // The registration happens as a side‑effect of requiring the module.
    // Trying to create a cipher for each algorithm proves that the
    // registration succeeded – otherwise forge.cipher.createCipher throws.
    const algorithms = [
      'DES-ECB', 'DES-CBC', 'DES-CFB', 'DES-OFB', 'DES-CTR',
      '3DES-ECB', '3DES-CBC', '3DES-CFB', '3DES-OFB', '3DES-CTR'
    ];
    const key = forge.util.createBuffer('\x01\x23\x45\x67\x89\xab\xcd\xef'); // 8‑byte key
    algorithms.forEach(name => {
      // 3DES needs a 24‑byte key; provide one for those cases.
      const useKey = name.startsWith('3DES')
        ? forge.util.createBuffer('\x01\x23\x45\x67\x89\xab\xcd\xef' +
                                 '\x01\x23\x45\x67\x89\xab\xcd\xef' +
                                 '\x01\x23\x45\x67\x89\xab\xcd\xef')
        : key;
      const cipher = forge.cipher.createCipher(name, useKey);
      assert(cipher, `Cipher for ${name} should be created`);
    });
  });

  /* ------------------------------------------------------------------ */
  /* 2.  _createKeys – key‑size validation (Triple‑DES)                  */
  /* ------------------------------------------------------------------ */
  it('should throw on an invalid Triple‑DES key size', function () {
    // Create a 3DES algorithm object directly.
    const alg = new forge.des.Algorithm('3DES-ECB', forge.cipher.modes.ecb);
    // A key that is NOT 24 bytes long (e.g., 16 bytes) must cause an error.
    const badKey = forge.util.createBuffer('0123456789ABCDEF'); // 16‑byte
    assert.throws(() => alg.initialize({ key: badKey }), /Invalid Triple-DES key size/);
  });

  it('should initialise correctly with a valid 3DES key', function () {
    const alg = new forge.des.Algorithm('3DES-ECB', forge.cipher.modes.ecb);
    const goodKey = forge.util.createBuffer(
      '0123456789ABCDEF' + // first 8 bytes
      '1111111111111111' + // second 8 bytes
      '2222222222222222'   // third 8 bytes
    ); // 24 bytes
    // No exception should be thrown.
    assert.doesNotThrow(() => alg.initialize({ key: goodKey }));
  });

  /* ------------------------------------------------------------------ */
  /* 3.  Core block encryption – known test vector (verifies _updateBlock) */
  /* ------------------------------------------------------------------ */
  it('should encrypt a single block to the known DES test vector', function () {
    // Test vector (from the original DES spec):
    //   Key = 0x133457799BBCDFF1
    //   Plaintext = 0x0123456789ABCDEF
    //   Ciphertext = 0x85E813540F0AB405
    const keyBytes = '\x13\x34\x57\x79\x9b\xbc\xdf\xf1';
    const plainBytes = '\x01\x23\x45\x67\x89\xab\xcd\xef';
    const expectedCipher = '\x85\xe8\x13\x54\x0f\x0a\xb4\x05';

    const key = forge.util.createBuffer(keyBytes);
    const cipher = forge.cipher.createCipher('DES-ECB', key);
    cipher.start();                     // ECB has no IV
    cipher.update(forge.util.createBuffer(plainBytes));
    cipher.finish();

    const result = cipher.output.getBytes();
    assert.strictEqual(result, expectedCipher);
  });

  /* ------------------------------------------------------------------ */
  /* 4.  _createCipher – default mode selection (CBC vs. ECB)           */
  /* ------------------------------------------------------------------ */
  it('should default to CBC when an IV is supplied and to ECB when IV is null', function () {
    const key = forge.util.createBuffer('\x01\x23\x45\x67\x89\xab\xcd\xef');
    const iv = forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00');

    // CBC (IV supplied)
    const cipherCBC = des.startEncrypting(key, iv);
    // The underlying algorithm name is stored as `algorithm.name`
    assert.strictEqual(cipherCBC.algorithm.name, 'DES-CBC');

    // ECB (IV is null)
    const cipherECB = des.startEncrypting(key, null);
    assert.strictEqual(cipherECB.algorithm.name, 'DES-ECB');
  });

  /* ------------------------------------------------------------------ */
  /* 5.  Round‑trip encryption/decryption using the deprecated API      */
  /* ------------------------------------------------------------------ */
  it('should encrypt and then decrypt correctly via startEncrypting/startDecrypting', function () {
    const key = forge.util.createBuffer('12345678'); // 8‑byte key
    const iv = forge.util.createBuffer('abcdefgh');   // 8‑byte IV
    const data = forge.util.createBuffer('HelloWorld1234'); // 16 bytes (2 blocks)

    // ---- encryption -------------------------------------------------
    const encryptor = des.startEncrypting(key, iv);
    encryptor.start(iv);
    encryptor.update(data);
    encryptor.finish();
    const encrypted = encryptor.output.getBytes();

    // ---- decryption -------------------------------------------------
    const decryptor = des.startDecrypting(key, iv);
    decryptor.start(iv);
    decryptor.update(forge.util.createBuffer(encrypted));
    decryptor.finish();
    const decrypted = decryptor.output.getBytes();

    assert.strictEqual(decrypted, data.getBytes());
  });

  /* ------------------------------------------------------------------ */
  /* 6.  Custom output buffer handling (via _createCipher)             */
  /* ------------------------------------------------------------------ */
  it('should write encrypted data into a user‑supplied output buffer', function () {
    const key = forge.util.createBuffer('\x01\x23\x45\x67\x89\xab\xcd\xef');
    const outBuf = forge.util.createBuffer(); // empty buffer supplied by caller

    // Pass the buffer as the third argument (`output`) to the deprecated helper.
    const cipher = des.startEncrypting(key, null, outBuf);
    cipher.start(null);
    // Encrypt a single block of zeros.
    cipher.update(forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00'));
    cipher.finish();

    // The cipher should have stored the result in `outBuf`.
    assert.strictEqual(cipher.output, outBuf);
    // Verify that the buffer now contains 8 bytes (the block size).
    assert.strictEqual(outBuf.length(), 8);
  });

  /* ------------------------------------------------------------------ */
  /* 7.  Edge case – encrypting with an empty plaintext                 */
  /* ------------------------------------------------------------------ */
  it('should produce an empty ciphertext when encrypting empty data', function () {
    const key = forge.util.createBuffer('\x01\x23\x45\x67\x89\xab\xcd\xef');
    const cipher = forge.cipher.createCipher('DES-ECB', key);
    cipher.start();
    // No update call – the input is empty.
    cipher.finish();

    const result = cipher.output.getBytes();
    assert.strictEqual(result.length, 0);
  });

  /* ------------------------------------------------------------------ */
  /* 8.  Error scenario – using a non‑buffer key with the public API   */
  /* ------------------------------------------------------------------ */
  it('should throw when a non‑buffer key is supplied to the public API', function () {
    const badKey = 'not-a-buffer';
    assert.throws(() => des.startEncrypting(badKey, null), /key/);
  });
});
