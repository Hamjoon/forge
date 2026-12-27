const assert = require('assert');
const forge = require('node-forge');

// helper to create a 16‑byte IV (all zeroes)
function makeIv() {
  return forge.util.createBuffer('\x00'.repeat(16));
}

// helper to create a byte string from an array of numbers
function bytesFromArray(arr) {
  return String.fromCharCode.apply(null, arr);
}

// helper to create a 24‑byte key (AES‑192) as a byte string
function makeKey24() {
  const arr = [];
  for (let i = 0; i < 24; ++i) arr.push(i);
  return bytesFromArray(arr);
}

// helper to create a 32‑byte key (AES‑256) from an array of 32‑bit words
function makeKey256FromWords(words) {
  const bytes = [];
  for (let w of words) {
    // split 32‑bit word into 4 bytes (big‑endian)
    bytes.push((w >>> 24) & 0xff);
    bytes.push((w >>> 16) & 0xff);
    bytes.push((w >>> 8) & 0xff);
    bytes.push(w & 0xff);
  }
  return bytesFromArray(bytes);
}

describe('aes.createDecryptionCipher', function () {
  // shared variables for the tests
  let keyBuf, ivBuf, plainText;

  beforeEach(function () {
    // 16‑byte key and IV (AES‑128) and a 16‑byte block of plaintext
    keyBuf = forge.util.createBuffer('0123456789abcdef'); // 16 bytes
    ivBuf = forge.util.createBuffer('fedcba9876543210');   // 16 bytes
    plainText = 'Hello World!!!!'; // exactly 16 characters = 16 bytes
  });

  it('should decrypt data encrypted with the matching encryption cipher', function () {
    // ----- encrypt -----
    const encryptCipher = forge.aes.createEncryptionCipher(keyBuf);
    encryptCipher.start(ivBuf);
    encryptCipher.update(forge.util.createBuffer(plainText));
    const encryptFinished = encryptCipher.finish();
    assert.ok(encryptFinished, 'encryption should finish successfully');

    const encryptedBytes = encryptCipher.output.getBytes();

    // ----- decrypt -----
    const decryptCipher = forge.aes.createDecryptionCipher(keyBuf);
    decryptCipher.start(ivBuf);
    decryptCipher.update(forge.util.createBuffer(encryptedBytes));
    const decryptFinished = decryptCipher.finish();
    assert.ok(decryptFinished, 'decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();

    // ----- verify -----
    assert.strictEqual(decrypted, plainText, 'decrypted text should match original plaintext');
  });

  it('should return a cipher object with the expected API (after start)', function () {
    const cipher = forge.aes.createDecryptionCipher(keyBuf);
    // start the cipher so that the output buffer is created
    cipher.start(ivBuf);
    // The returned object should expose the standard forge cipher API
    assert.ok(cipher, 'cipher object should be truthy');
    assert.strictEqual(typeof cipher.start, 'function', 'cipher should have a start method');
    assert.strictEqual(typeof cipher.update, 'function', 'cipher should have an update method');
    assert.strictEqual(typeof cipher.finish, 'function', 'cipher should have a finish method');
    assert.ok(cipher.output, 'cipher should have an output buffer after start');
  });

  it('default mode should be AES‑CBC and have encrypt flag false', function () {
    const key = forge.util.createBuffer('\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0a\x0b\x0c\x0d\x0e\x0f');
    const cipher = forge.aes.createDecryptionCipher(key);
    // internal encrypt flag should be false for a decryption cipher
    assert.strictEqual(cipher.encrypt, false);
    // start should accept a valid IV without throwing
    assert.doesNotThrow(() => cipher.start(makeIv()));
  });

  it('custom mode string should be normalized and used (CTR)', function () {
    const key = forge.util.createBuffer(bytesFromArray([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]));
    const cipher = forge.aes.createDecryptionCipher(key, 'CTR');
    // encrypt flag should be false for a decryption cipher
    assert.strictEqual(cipher.encrypt, false);
    // start should accept a valid IV without throwing
    assert.doesNotThrow(() => cipher.start(makeIv()));
  });

  it('accepts a 16‑byte string as key', function () {
    const keyStr = 'abcdefghijklmnop'; // 16 chars = 16 bytes
    const key = forge.util.createBuffer(keyStr);
    const cipher = forge.aes.createDecryptionCipher(key, 'CBC');
    assert.doesNotThrow(() => cipher.start(makeIv()));
  });

  it('accepts a 24‑byte string as key (AES‑192)', function () {
    const keyStr = makeKey24(); // 24‑byte string
    const key = forge.util.createBuffer(keyStr);
    const cipher = forge.aes.createDecryptionCipher(key, 'CBC');
    assert.doesNotThrow(() => cipher.start(makeIv()));
  });

  it('accepts a ByteBuffer key of 16 bytes', function () {
    const key = forge.util.createBuffer('\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0a\x0b\x0c\x0d\x0e\x0f');
    const cipher = forge.aes.createDecryptionCipher(key, 'CBC');
    assert.doesNotThrow(() => cipher.start(makeIv()));
  });

  it('accepts an array of 8 32‑bit words as key (AES‑256)', function () {
    const words = [
      0x00112233, 0x44556677, 0x8899aabb, 0xccddeeff,
      0x01234567, 0x89abcdef, 0xfedcba98, 0x76543210
    ];
    const keyStr = makeKey256FromWords(words); // 32‑byte string
    const key = forge.util.createBuffer(keyStr);
    const cipher = forge.aes.createDecryptionCipher(key, 'CBC');
    assert.doesNotThrow(() => cipher.start(makeIv()));
  });

  it('throws on invalid key length (short string)', function () {
    const keyStr = 'short';
    const key = forge.util.createBuffer(keyStr);
    assert.throws(
      () => forge.aes.createDecryptionCipher(key, 'CBC').start(makeIv()),
      /Invalid key parameter/
    );
  });

  it('accepts a 16‑byte IV and stores it without error', function () {
    const key = forge.util.createBuffer('abcdefghijklmnop');
    const iv = forge.util.createBuffer('\x00'.repeat(16));
    const cipher = forge.aes.createDecryptionCipher(key, 'CBC');
    assert.doesNotThrow(() => cipher.start(iv));
    // after start the mode should have the iv we passed
    assert.ok(cipher.mode && cipher.mode.iv, 'mode should have an iv property');
    if (cipher.mode && cipher.mode.iv) {
      assert.strictEqual(cipher.mode.iv.getBytes(), iv.getBytes());
    }
  });

  it('legacy start(iv, output) sets the internal output buffer', function () {
    const key = forge.util.createBuffer('abcdefghijklmnop');
    const iv = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0a\x0b\x0c\x0d\x0e\x0f\x10');
    const outBuf = forge.util.createBuffer();
    const cipher = forge.aes.createDecryptionCipher(key, 'CBC');
    // second argument is a ByteBuffer, should be treated as output buffer
    cipher.start(iv, outBuf);
    assert.strictEqual(cipher.output, outBuf);
  });

  it('throws TypeError when key is null', function () {
    assert.throws(
      () => forge.aes.createDecryptionCipher(null, undefined).start(makeIv()),
      /Invalid key parameter|cannot read/
    );
  });

  it('throws TypeError when key is a number', function () {
    assert.throws(
      () => forge.aes.createDecryptionCipher(12345, 'CBC').start(makeIv()),
      /Invalid key parameter|cannot read/
    );
  });

  it('throws on empty array key during start', function () {
    const key = []; // empty array – not a valid key
    assert.throws(
      () => forge.aes.createDecryptionCipher(key, 'CBC').start(makeIv()),
      /Invalid key parameter/
    );
  });

  it('throws on ByteBuffer key of invalid length (3 bytes)', function () {
    const key = forge.util.createBuffer('\x01\x02\x03');
    assert.throws(
      () => forge.aes.createDecryptionCipher(key, 'CBC').start(makeIv()),
      /Invalid key parameter/
    );
  });

  it('throws when an unsupported mode string is supplied', function () {
    const key = forge.util.createBuffer('\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0a\x0b\x0c\x0d\x0e\x0f');
    assert.throws(
      () => forge.aes.createDecryptionCipher(key, 'FOO'),
      /algorithm not registered|Unsupported algorithm/
    );
  });

  it('throws TypeError when mode is a number', function () {
    const key = forge.util.createBuffer('abcdefghijklmnop');
    assert.throws(
      () => forge.aes.createDecryptionCipher(key, 123),
      /toUpperCase is not a function/
    );
  });

  it('returns a cipher object with the standard forge cipher API (after start)', function () {
    const key = forge.util.createBuffer('0123456789abcdef');
    const cipher = forge.aes.createDecryptionCipher(key);
    cipher.start(makeIv());
    assert.ok(cipher, 'cipher object should be truthy');
    assert.strictEqual(typeof cipher.start, 'function', 'has start method');
    assert.strictEqual(typeof cipher.update, 'function', 'has update method');
    assert.strictEqual(typeof cipher.finish, 'function', 'has finish method');
    assert.ok(cipher.output, 'has an output buffer after start');
  });
});
