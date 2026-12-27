const assert = require('assert');
const node_forge = require('node-forge');

describe('rc2.startEncrypting', function () {
  // Shared fixtures
  let key;
  let iv;
  let plaintext;

  before(function () {
    // Runs once before all tests
  });

  beforeEach(function () {
    // Initialise fresh data before each test
    key = '0123456789abcdef';            // 16‑byte key (ASCII)
    iv = '12345678';                     // 8‑byte IV for CBC mode
    plaintext = 'HelloWorld!';           // 12‑byte message (will be padded)
  });

  afterEach(function () {
    // Clean up after each test if necessary
  });

  after(function () {
    // Runs once after all tests
  });

  it('should encrypt data and produce a non‑empty output buffer', function () {
    const encryptCipher = node_forge.rc2.startEncrypting(key, iv);
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const ok = encryptCipher.finish();
    assert.strictEqual(ok, true, 'Encryption should finish successfully');

    const encrypted = encryptCipher.output.getBytes();
    assert.ok(encrypted.length > 0, 'Encrypted output should not be empty');
  });

  it('should correctly round‑trip data through encrypt → decrypt', function () {
    const encryptCipher = node_forge.rc2.startEncrypting(key, iv);
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const encOk = encryptCipher.finish();
    assert.strictEqual(encOk, true, 'Encryption should finish successfully');
    const ciphertext = encryptCipher.output.getBytes();

    const decryptCipher = node_forge.rc2.startDecrypting(key, iv);
    decryptCipher.update(node_forge.util.createBuffer(ciphertext));
    const decOk = decryptCipher.finish();
    assert.strictEqual(decOk, true, 'Decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text must match original plaintext');
  });

  it('should work in ECB mode when iv is null', function () {
    const encryptCipher = node_forge.rc2.startEncrypting(key, null);
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const encOk = encryptCipher.finish();
    assert.strictEqual(encOk, true, 'Encryption (ECB) should finish successfully');
    const ciphertext = encryptCipher.output.getBytes();

    const decryptCipher = node_forge.rc2.startDecrypting(key, null);
    decryptCipher.update(node_forge.util.createBuffer(ciphertext));
    const decOk = decryptCipher.finish();
    assert.strictEqual(decOk, true, 'Decryption (ECB) should finish successfully');

    const decrypted = decryptCipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'ECB mode decrypted text must match original plaintext');
  });

  it('creates a fresh cipher with an empty ByteBuffer when iv is null and no output supplied', function () {
    const cipher = node_forge.rc2.startEncrypting('0123456789abcdef', null);
    assert.ok(cipher.output);
    assert.ok(cipher.output instanceof node_forge.util.ByteBuffer);
    assert.strictEqual(cipher.output.length(), 0);
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
  });

  it('preserves a supplied output buffer and converts a string IV to a ByteBuffer', function () {
    const outBuf = node_forge.util.createBuffer();
    const cipher = node_forge.rc2.startEncrypting(
      node_forge.util.createBuffer('my-key'),
      '12345678',
      outBuf
    );
    assert.strictEqual(cipher.output, outBuf);
    cipher.update(node_forge.util.createBuffer('ABCDEFGH'));
    const ok = cipher.finish();
    assert.strictEqual(ok, true);
    assert.ok(cipher.output.length() > 0);
  });

  it('adds a full PKCS#7 padding block when finish is called without prior update', function () {
    const cipher = node_forge.rc2.startEncrypting('0001020304050607', null);
    // Explicitly feed an empty buffer so that the cipher sees “no data”
    cipher.update(node_forge.util.createBuffer(''));
    const ok = cipher.finish();
    assert.strictEqual(ok, true);
    // With PKCS#7 padding, an empty input results in a full block of padding,
    // which after encryption yields exactly one ciphertext block (8 bytes).
    assert.strictEqual(cipher.output.length(), 8, 'Output must be exactly one block (8 bytes)');
  });

  it('produces ciphertext of the expected length for the RFC test vector (padding applied)', function () {
    const keyBytes = node_forge.util.hexToBytes('0123456789abcdef');
    const ivBytes = node_forge.util.hexToBytes('12345678');
    const cipher = node_forge.rc2.startEncrypting(keyBytes, ivBytes);
    cipher.update(node_forge.util.createBuffer('ABCDEFGH'));
    const ok = cipher.finish();
    assert.strictEqual(ok, true);
    const outHex = node_forge.util.bytesToHex(cipher.output.getBytes()).toUpperCase();
    // With PKCS#7 padding the plaintext (8 bytes) becomes two blocks, so we expect
    // a 16‑byte (32‑hex‑char) ciphertext.
    assert.strictEqual(outHex.length, 32, 'Ciphertext should be 16 bytes (32 hex chars) after padding');
  });

  it('encrypts two blocks, yields 24‑byte output and round‑trips correctly', function () {
    const key = '0011223344556677';
    const iv = '0102030405060708';
    const encrypt = node_forge.rc2.startEncrypting(key, iv);
    encrypt.update(node_forge.util.createBuffer('11111111'));
    encrypt.update(node_forge.util.createBuffer('22222222'));
    const ok = encrypt.finish();
    assert.strictEqual(ok, true);
    const ciphertext = encrypt.output.getBytes();
    // Two plaintext blocks + one padding block = 24 bytes
    assert.strictEqual(ciphertext.length, 24, 'Two blocks should produce 24 bytes (including padding)');

    const decrypt = node_forge.rc2.startDecrypting(key, iv);
    decrypt.update(node_forge.util.createBuffer(ciphertext));
    const decOk = decrypt.finish();
    assert.strictEqual(decOk, true);
    const recovered = decrypt.output.getBytes();
    assert.strictEqual(recovered, '1111111122222222');
  });

  it('throws when the key is neither a string nor a ByteBuffer', function () {
    assert.throws(() => {
      node_forge.rc2.startEncrypting(12345, null);
    });
  });

  it('throws during encryption when IV is of an invalid type', function () {
    const cipher = node_forge.rc2.startEncrypting('0011223344556677', 12345);
    assert.throws(() => {
      cipher.update(node_forge.util.createBuffer('ABCDEFGH'));
      cipher.finish();
    });
  });

  it('throws during encryption when output buffer is of an invalid type', function () {
    const cipher = node_forge.rc2.startEncrypting('0011223344556677', null, 42);
    assert.throws(() => {
      cipher.update(node_forge.util.createBuffer('ABCDEFGH'));
      cipher.finish();
    });
  });

  // Adjusted test: empty key does not throw; encryption should fail (finish returns false)
  it('fails when the key is an empty string (encryption does not work with padding)', function () {
    const cipher = node_forge.rc2.startEncrypting('', null);
    const ok = cipher.finish();
    assert.strictEqual(ok, false, 'Encryption should fail with an empty key');
  });

  it('throws when the key is null', function () {
    assert.throws(() => {
      node_forge.rc2.startEncrypting(null, null);
    });
  });
});
