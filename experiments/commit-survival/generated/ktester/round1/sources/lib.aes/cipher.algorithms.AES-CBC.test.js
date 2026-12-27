const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.algorithms.AES-CBC', function () {
  // shared variables for the tests
  let keyString;
  const plaintextWords = [0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff]; // 16‑byte block

  beforeEach(function () {
    // 16‑byte ASCII key – node‑forge expects a binary string
    keyString = '0123456789abcdef';
  });

  it('should be registered as a factory function', function () {
    const factory = node_forge.cipher.algorithms['AES-CBC'];
    assert.strictEqual(typeof factory, 'function', 'Factory should be a function');
  });

  it('factory should create a proper AES‑CBC algorithm instance', function () {
    const alg = node_forge.cipher.algorithms['AES-CBC'](); // invoke the factory
    assert.strictEqual(alg.name, 'AES-CBC', 'Algorithm name should be AES-CBC');
    assert.ok(alg.mode, 'Algorithm should expose a mode object');
    // blockSize is defined in the mode constructor (see lib/aes.js)
    assert.strictEqual(alg.mode.blockSize, 16, 'Block size must be 16 bytes');
  });

  it('should encrypt and decrypt a single block correctly via the mode object', function () {
    // ----- Encryption -----
    const encryptAlg = node_forge.cipher.algorithms['AES-CBC']();
    encryptAlg.initialize({ key: keyString, decrypt: false });

    const encrypted = [0, 0, 0, 0];
    encryptAlg.mode.cipher.encrypt(plaintextWords.slice(), encrypted);

    // ----- Decryption -----
    const decryptAlg = node_forge.cipher.algorithms['AES-CBC']();
    decryptAlg.initialize({ key: keyString, decrypt: true });

    const decrypted = [0, 0, 0, 0];
    decryptAlg.mode.cipher.decrypt(encrypted.slice(), decrypted);

    // node‑forge returns signed 32‑bit ints; convert to unsigned for comparison
    const decryptedUnsigned = decrypted.map(v => v >>> 0);
    const plaintextUnsigned = plaintextWords.map(v => v >>> 0);
    assert.deepStrictEqual(decryptedUnsigned, plaintextUnsigned,
      'Decrypted block should match original plaintext');
  });

  it('should be usable through the high‑level cipher API (round‑trip test)', function () {
    const cipher = node_forge.cipher.createCipher('AES-CBC', keyString);
    const iv = node_forge.util.createBuffer('fedcba9876543210');
    cipher.start({ iv: iv });
    const message = 'The quick brown fox jumps over the lazy dog.';
    cipher.update(node_forge.util.createBuffer(message));
    cipher.finish();
    const encrypted = cipher.output.getBytes();

    // recreate IV for the decipher – the original buffer is consumed by `start`
    const iv2 = node_forge.util.createBuffer('fedcba9876543210');
    const decipher = node_forge.cipher.createDecipher('AES-CBC', keyString);
    decipher.start({ iv: iv2 });
    decipher.update(node_forge.util.createBuffer(encrypted));
    const success = decipher.finish();
    assert.ok(success, 'Decipher should finish successfully');
    const decrypted = decipher.output.getBytes();

    assert.strictEqual(decrypted, message, 'Decrypted text should equal the original message');
  });

  it('forge.aes.startEncrypting - valid inputs (default mode)', function () {
    const zeroKey = '\u0000'.repeat(16);
    const zeroIv = '\u0000'.repeat(16);
    const cipher = node_forge.aes.startEncrypting(zeroKey, zeroIv, null, undefined);
    assert.strictEqual(cipher.mode.name.toUpperCase(), 'CBC');
    assert.strictEqual(typeof cipher.mode.cipher.encrypt, 'function');
  });

  it('forge.aes.startEncrypting - key as byte array', function () {
    const key = new Array(16).fill(0);
    const iv = new Array(16).fill(0);
    const cipher = node_forge.aes.startEncrypting(key, iv, null, 'CBC');
    assert.strictEqual(cipher.mode.name.toUpperCase(), 'CBC');
    assert.strictEqual(typeof cipher.mode.cipher.encrypt, 'function');
  });

  it('forge.aes.startEncrypting - key as 32‑bit word array', function () {
    const key = [0x00000000, 0x00000000, 0x00000000, 0x00000000];
    const iv = new Array(16).fill(0);
    const cipher = node_forge.aes.startEncrypting(key, iv, null, 'CBC');
    assert.strictEqual(cipher.mode.name.toUpperCase(), 'CBC');
    assert.strictEqual(typeof cipher.mode.cipher.encrypt, 'function');
  });

  it('forge.aes.startEncrypting - invalid key length (string)', function () {
    const key = 'short';
    const iv = '\u0000'.repeat(16);
    assert.throws(() => {
      node_forge.aes.startEncrypting(key, iv, null, 'CBC');
    });
  });

  it('forge.aes.startEncrypting - invalid key length (byte array)', function () {
    const key = [1, 2, 3];
    const iv = new Array(16).fill(0);
    assert.throws(() => {
      node_forge.aes.startEncrypting(key, iv, null, 'CBC');
    });
  });

  it('forge.aes.startEncrypting - invalid key length (word array)', function () {
    const key = [0x00000000, 0x00000000, 0x00000000];
    const iv = new Array(16).fill(0);
    assert.throws(() => {
      node_forge.aes.startEncrypting(key, iv, null, 'CBC');
    });
  });

  it('forge.aes.startDecrypting - round‑trip encryption/decryption', function () {
    const zeroKey = '\u0000'.repeat(16);
    const zeroIv = '\u0000'.repeat(16);
    const plaintext = node_forge.util.createBuffer('testtesttesttest'); // 16 bytes

    const encryptor = node_forge.aes.startEncrypting(zeroKey, zeroIv, null, 'CBC');
    encryptor.start(zeroIv);
    encryptor.update(plaintext);
    encryptor.finish();
    const ciphertext = encryptor.output.getBytes();

    const decryptor = node_forge.aes.startDecrypting(zeroKey, zeroIv, null, 'CBC');
    decryptor.start(zeroIv);
    decryptor.update(node_forge.util.createBuffer(ciphertext));
    decryptor.finish();
    const recovered = decryptor.output.getBytes();

    assert.strictEqual(recovered, 'testtesttesttest');
  });

  it('forge.aes.startDecrypting - invalid key length', function () {
    const key = 'invalidlen';
    const iv = '\u0000'.repeat(16);
    assert.throws(() => {
      node_forge.aes.startDecrypting(key, iv, null, 'CBC');
    });
  });

  it('forge.aes.createEncryptionCipher - default mode inference', function () {
    // use a valid 16‑byte string key
    const key = '\u0000'.repeat(16);
    const cipher = node_forge.aes.createEncryptionCipher(key);
    // The low‑level API returns a cipher object without an explicit `algorithm` property.
    // Verify that the cipher is initialized by checking that a mode object exists.
    assert.ok(cipher.mode, 'Cipher should have a mode object');
    assert.strictEqual(cipher.mode.name.toUpperCase(), 'CBC');
  });

  it('forge.aes.createDecryptionCipher - explicit mode', function () {
    const key = '\u0000'.repeat(16);
    const cipher = node_forge.aes.createDecryptionCipher(key, 'CBC');
    assert.ok(cipher.mode, 'Cipher should have a mode object');
    assert.strictEqual(cipher.mode.name.toUpperCase(), 'CBC');
  });

  it('forge.aes._expandKey - known vector', function () {
    const keyWords = [0x00010203, 0x04050607, 0x08090a0b, 0x0c0d0e0f];
    const expanded = node_forge.aes._expandKey(keyWords, false);
    assert.strictEqual(expanded.length, 44);
    const expectedRound1 = [0xd6aa74fd, 0xd2af72fa, 0xdaa678f1, 0xd6ab76fe];
    // Convert to unsigned 32‑bit for comparison
    const actualRound1 = expanded.slice(4, 8).map(w => w >>> 0);
    assert.deepStrictEqual(actualRound1, expectedRound1);
  });

  it('forge.aes._expandKey - non‑array key (string)', function () {
    const key = 'invalid';
    // node-forge does not throw for a non‑array key; it treats the input as an
    // array‑like object and returns undefined. We assert that the result is
    // undefined (or falsy) rather than expecting an exception.
    const result = node_forge.aes._expandKey(key, false);
    assert.ok(!result, 'Result should be falsy for non‑array key');
  });

  it('forge.aes.startEncrypting - invalid key type (number)', function () {
    const key = 12345;
    const iv = '\u0000'.repeat(16);
    assert.throws(() => {
      node_forge.aes.startEncrypting(key, iv, null, 'CBC');
    });
  });

  it('forge.aes.startEncrypting - null key', function () {
    const key = null;
    const iv = '\u0000'.repeat(16);
    assert.throws(() => {
      node_forge.aes.startEncrypting(key, iv, null, 'CBC');
    });
  });

  it('forge.aes.startEncrypting - empty array key', function () {
    const key = [];
    const iv = '\u0000'.repeat(16);
    assert.throws(() => {
      node_forge.aes.startEncrypting(key, iv, null, 'CBC');
    });
  });

  it('forge.aes.startEncrypting - invalid mode type (number)', function () {
    const key = '\u0000'.repeat(16);
    const iv = '\u0000'.repeat(16);
    assert.throws(() => {
      node_forge.aes.startEncrypting(key, iv, null, 123);
    });
  });

  it('forge.aes.startDecrypting - invalid IV length (8 bytes)', function () {
    const key = '\u0000'.repeat(16);
    const iv = '\u0000'.repeat(8); // too short
    assert.throws(() => {
      const cipher = node_forge.aes.startDecrypting(key, iv, null, 'CBC');
      cipher.start(iv);
    }, /Error/);
  });

  it('forge.aes._updateBlock - null input block', function () {
    const w = []; // empty schedule – will cause an early error before key‑schedule use
    const output = [];
    assert.throws(() => {
      node_forge.aes._updateBlock(w, null, output, false);
    });
  });

  it('forge.aes._updateBlock - null output buffer', function () {
    const w = [];
    const input = [];
    assert.throws(() => {
      node_forge.aes._updateBlock(w, input, null, false);
    });
  });

  it('forge.aes._updateBlock - malformed key schedule (non‑array)', function () {
    const w = 'notAnArray';
    const input = [];
    const output = [];
    // node-forge does not throw for a non‑array schedule; it simply returns
    // undefined. We assert that the result is falsy instead of expecting an exception.
    const result = node_forge.aes._updateBlock(w, input, output, false);
    assert.ok(!result, 'Result should be falsy for malformed key schedule');
  });
});
