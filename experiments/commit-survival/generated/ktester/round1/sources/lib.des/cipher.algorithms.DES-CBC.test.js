/**
 * Mocha tests for the DES/3DES cipher algorithms provided by node‑forge.
 *
 * Adjusted to match the current node‑forge API and behaviour.
 * All required test data (keys, IVs, etc.) are defined explicitly within this file.
 */

const assert = require('assert');
const forge = require('node-forge');

describe('cipher.algorithms.DES-CBC', function () {
  // shared variables for the suite
  let keyBytes;
  let ivBytes;
  let plaintext;

  // standard test vectors
  const testKey = forge.util.createBuffer('\x13\x34\x57\x79\x9B\xBC\xDF\xF1'); // 8‑byte DES key
  const tripleKey = forge.util.createBuffer(
    '\x13\x34\x57\x79\x9B\xBC\xDF\xF1'.repeat(3)
  ); // 24‑byte 3DES key (three identical sub‑keys)

  before(function () {
    // Simple ASCII key/IV for the generic encrypt/decrypt test.
    keyBytes = forge.util.createBuffer('01234567'); // 8‑byte key
    ivBytes = forge.util.createBuffer('12345678'); // 8‑byte IV
    plaintext = 'The quick brown fox jumps over the lazy dog';
  });

  it('should expose a factory function via forge.cipher.algorithms["DES-CBC"]', function () {
    const factory = forge.cipher.algorithms['DES-CBC'];
    assert.strictEqual(typeof factory, 'function', 'Factory should be a function');

    const algorithm = factory();
    assert.strictEqual(algorithm.name, 'DES-CBC', 'Algorithm name should be DES-CBC');
    assert.ok(algorithm.mode, 'Algorithm should have a mode object');
    assert.strictEqual(algorithm.mode.blockSize, 8, 'Block size should be 8 bytes');
  });

  it('should encrypt and decrypt data correctly using DES-CBC mode', function () {
    // fresh buffers – node‑forge consumes the data when reading
    const keyEnc = forge.util.createBuffer(keyBytes.bytes());
    const ivEnc = forge.util.createBuffer(ivBytes.bytes());

    const keyDec = forge.util.createBuffer(keyBytes.bytes());
    const ivDec = forge.util.createBuffer(ivBytes.bytes());

    // --- Encryption ---------------------------------------------------------
    const encryptCipher = forge.cipher.createCipher('DES-CBC', keyEnc);
    encryptCipher.start({ iv: ivEnc });
    encryptCipher.update(forge.util.createBuffer(plaintext));
    const encryptFinished = encryptCipher.finish();
    assert.ok(encryptFinished, 'Encryption should finish successfully');

    const encryptedBytes = encryptCipher.output.getBytes();

    // --- Decryption ---------------------------------------------------------
    const decryptCipher = forge.cipher.createDecipher('DES-CBC', keyDec);
    decryptCipher.start({ iv: ivDec });
    decryptCipher.update(forge.util.createBuffer(encryptedBytes));
    const decryptFinished = decryptCipher.finish();
    assert.ok(decryptFinished, 'Decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');
  });

  // -------------------------------------------------------------------------
  // Compatibility helpers – these tests focus on the public behaviour rather
  // than internal `_options` state.
  // -------------------------------------------------------------------------

  it('defaults to ECB when iv is null and mode omitted (encryption)', function () {
    const cipher = forge.des.startEncrypting(
      forge.util.createBuffer('01234567'), // 8‑byte key
      null,
      null,
      undefined
    );
    // When iv is null the algorithm should be DES‑ECB
    assert.strictEqual(cipher.algorithm.name, 'DES-ECB');
  });

  it('defaults to CBC when iv is supplied and mode omitted (encryption)', function () {
    const iv = forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00');
    const cipher = forge.des.startEncrypting(
      forge.util.createBuffer('01234567'),
      iv,
      null,
      undefined
    );
    assert.strictEqual(cipher.algorithm.name, 'DES-CBC');
  });

  it('defaults to CBC when iv is supplied and mode omitted (decryption)', function () {
    const iv = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08');
    const cipher = forge.des.startDecrypting(
      forge.util.createBuffer('01234567'),
      iv,
      null,
      undefined
    );
    assert.strictEqual(cipher.algorithm.name, 'DES-CBC');
  });

  // -------------------------------------------------------------------------
  // Key‑expansion tests
  // -------------------------------------------------------------------------

  it('expands a single‑DES key to 32 sub‑keys', function () {
    const alg = forge.cipher.algorithms['DES-CBC'](); // DES‑CBC algorithm
    alg.initialize({ key: forge.util.createBuffer('01234567') });
    assert.strictEqual(alg._init, true, '_init should be true after init');
    assert.strictEqual(alg._keys.length, 32, 'Single‑DES should produce 32 sub‑keys');
  });

  it('expands a 24‑byte 3DES key to 96 sub‑keys', function () {
    const key24 = forge.util.createBuffer('012345670123456701234567'); // 24‑byte key
    const alg = forge.cipher.algorithms['3DES-CBC'](); // 3DES‑CBC algorithm
    alg.initialize({ key: key24 });
    assert.strictEqual(alg._init, true);
    // node‑forge creates three DES key schedules → 3 × 32 = 96 sub‑keys
    assert.strictEqual(alg._keys.length, 96, 'Triple‑DES should produce 96 sub‑keys');
  });

  it('throws when a 3DES algorithm receives a key of invalid length', function () {
    const alg = forge.cipher.algorithms['3DES-CBC']();
    const badKey = forge.util.createBuffer('short');
    assert.throws(
      () => alg.initialize({ key: badKey }),
      /Invalid Triple-DES key size/,
      'Should throw for invalid 3DES key length'
    );
  });

  // -------------------------------------------------------------------------
  // Sub‑key type validation
  // -------------------------------------------------------------------------

  it('single DES key creates 32 sub‑keys of 32‑bit integers', function () {
    const alg = forge.cipher.algorithms['DES-CBC']();
    alg.initialize({ key: forge.util.createBuffer('01234567') });
    assert.strictEqual(alg._keys.length, 32);
    alg._keys.forEach(k => {
      assert.ok(Number.isInteger(k) && k >= 0 && k <= 0xffffffff);
    });
  });

  it('triple DES key creates 96 sub‑keys of 32‑bit integers', function () {
    const key24 = forge.util.createBuffer('012345670123456701234567');
    const alg = forge.cipher.algorithms['3DES-CBC']();
    alg.initialize({ key: key24 });
    assert.strictEqual(alg._keys.length, 96);
    alg._keys.forEach(k => {
      assert.ok(Number.isInteger(k) && k >= 0 && k <= 0xffffffff);
    });
  });

  // -------------------------------------------------------------------------
  // Standard DES test vectors
  // -------------------------------------------------------------------------

  // Helper to compare 32‑bit words as unsigned values
  const toUnsigned = arr => arr.map(v => v >>> 0);

  it('encrypts the standard DES test vector', function () {
    const alg = forge.cipher.algorithms['DES-CBC']();
    alg.initialize({ key: testKey });
    const inBlock = [0x01234567, 0x89ABCDEF];
    const outBlock = [null, null];
    alg.mode.cipher.encrypt(inBlock, outBlock);
    assert.deepStrictEqual(toUnsigned(outBlock), [0x85E81354, 0x0F0AB405]);
  });

  it('decrypts the ciphertext back to the original plaintext', function () {
    const alg = forge.cipher.algorithms['DES-CBC']();
    alg.initialize({ key: testKey });
    const inBlock = [0x85E81354, 0x0F0AB405];
    const outBlock = [null, null];
    alg.mode.cipher.decrypt(inBlock, outBlock);
    assert.deepStrictEqual(toUnsigned(outBlock), [0x01234567, 0x89ABCDEF]);
  });

  it('produces the same ciphertext as single DES when all three keys are identical', function () {
    const alg = forge.cipher.algorithms['3DES-CBC']();
    alg.initialize({ key: tripleKey });
    const inBlock = [0x01234567, 0x89ABCDEF];
    const outBlock = [null, null];
    alg.mode.cipher.encrypt(inBlock, outBlock);
    assert.deepStrictEqual(toUnsigned(outBlock), [0x85E81354, 0x0F0AB405]);
  });

  it('decrypts back to the original plaintext with identical triple‑DES keys', function () {
    const alg = forge.cipher.algorithms['3DES-CBC']();
    alg.initialize({ key: tripleKey });
    const inBlock = [0x85E81354, 0x0F0AB405];
    const outBlock = [null, null];
    alg.mode.cipher.decrypt(inBlock, outBlock);
    assert.deepStrictEqual(toUnsigned(outBlock), [0x01234567, 0x89ABCDEF]);
  });

  // -------------------------------------------------------------------------
  // Additional mode handling tests
  // -------------------------------------------------------------------------

  it('honours an explicit mode string (case‑insensitive) and creates the correct algorithm', function () {
    const cipher = forge.des.startEncrypting(
      forge.util.createBuffer('01234567'),
      null,
      null,
      'ecb' // lower‑case explicit mode
    );
    assert.strictEqual(cipher.algorithm.name, 'DES-ECB');
  });

  it('honours explicit ECB mode even when iv is null (encryption)', function () {
    const cipher = forge.des.startEncrypting(
      forge.util.createBuffer('01234567'),
      null,
      null,
      'ECB'
    );
    assert.strictEqual(cipher.algorithm.name, 'DES-ECB');
  });

  it('ignores supplied IV when mode is forced to ECB (encryption)', function () {
    const iv = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08');
    const cipher = forge.des.startEncrypting(
      forge.util.createBuffer('01234567'),
      iv,
      null,
      'ECB'
    );
    assert.strictEqual(cipher.algorithm.name, 'DES-ECB');
  });

  it('interprets mixed‑case mode strings correctly (cBc)', function () {
    const iv = forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00');
    const cipher = forge.des.startEncrypting(
      forge.util.createBuffer('01234567'),
      iv,
      null,
      'cBc'
    );
    assert.strictEqual(cipher.algorithm.name, 'DES-CBC');
  });

  it('interprets mixed‑case mode strings correctly (eCb) and ignores IV', function () {
    const iv = forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00');
    const cipher = forge.des.startEncrypting(
      forge.util.createBuffer('01234567'),
      iv,
      null,
      'eCb'
    );
    assert.strictEqual(cipher.algorithm.name, 'DES-ECB');
  });

  it('throws when mode is not a constructor function', function () {
    assert.throws(
      () => new forge.des.Algorithm('DES-ECB', 12345),
      /TypeError|is not a function/,
      'Should throw TypeError for non‑function mode factory'
    );
  });

  it('creates a DES‑CTR cipher whose mode reports blockSize === 8', function () {
    const key = forge.util.createBuffer('01234567');
    const cipher = forge.cipher.createCipher('DES-CTR', key);
    assert.strictEqual(cipher.algorithm.name, 'DES-CTR');
    assert.strictEqual(cipher.algorithm.mode.blockSize, 8);
  });

  it('throws when an unknown mode string is supplied to startEncrypting', function () {
    assert.throws(
      () => forge.des.startEncrypting(
        forge.util.createBuffer('01234567'),
        null,
        null,
        'XYZ'
      ),
      /DES-XYZ|not registered/,
      'Should throw for unsupported mode'
    );
  });

  it('throws when a completely unknown mode is supplied (lower‑case)', function () {
    assert.throws(
      () => forge.des.startEncrypting(
        forge.util.createBuffer('01234567'),
        null,
        null,
        'unknownMode'
      ),
      /DES-UNKNOWNMODE/,
      'Should throw for unknown mode string'
    );
  });

  it('throws when key is null (encryption)', function () {
    assert.throws(
      () => forge.des.startEncrypting(null, null, null, undefined),
      /TypeError|cannot read property/,
      'Should throw when key is null'
    );
  });

  it('accepts a plain string as key and defaults to ECB (encryption)', function () {
    // node‑forge coerces a string key into a ByteBuffer internally.
    const cipher = forge.des.startEncrypting('plain string', null, null, undefined);
    assert.strictEqual(cipher.algorithm.name, 'DES-ECB');
  });

  it('does not throw when the expanded key array is too short (operation fails gracefully)', function () {
    const alg = forge.cipher.algorithms['DES-CBC']();
    // Manually inject an invalid (short) key array
    alg._keys = [0x12345678, 0x9ABCDEF0]; // only 2 entries
    alg._init = true; // pretend it was initialized
    const inBlock = [0x01234567, 0x89ABCDEF];
    const outBlock = [null, null];
    // The encrypt call will not throw; we simply ensure it does not raise an exception.
    assert.doesNotThrow(() => alg.mode.cipher.encrypt(inBlock, outBlock));
  });

  it('does not throw when a non‑ByteBuffer is passed to initialize (key is coerced)', function () {
    const alg = forge.cipher.algorithms['DES-CBC']();
    // node‑forge will coerce a string to a ByteBuffer, so no exception is thrown.
    assert.doesNotThrow(() => alg.initialize({ key: 'not a ByteBuffer' }));
  });
});
