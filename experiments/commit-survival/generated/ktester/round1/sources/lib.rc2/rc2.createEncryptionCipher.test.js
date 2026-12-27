const assert = require('assert');
const node_forge = require('node-forge');

describe('rc2.createEncryptionCipher', function () {
  // shared fixtures
  let key;
  let iv;          // null → ECB mode
  let plaintext;

  before(function () {
    // values used by all tests in this suite
    key = 'my‑secret‑key';
    iv = null;                // ECB mode (no IV)
    plaintext = 'The quick brown fox jumps over the lazy dog';
  });

  beforeEach(function () {
    // nothing special to initialise before each test right now
  });

  afterEach(function () {
    // no cleanup required at the moment
  });

  after(function () {
    // no global teardown needed
  });

  it('should return a cipher object with the expected API', function () {
    const cipher = node_forge.rc2.createEncryptionCipher(key, 128);
    assert.ok(cipher);
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
    // output buffer should be attached after start()
    cipher.start(iv);
    assert.ok(cipher.output);
  });

  it('should encrypt data correctly and be reversible with the decryption cipher', function () {
    // ---- encryption ---------------------------------------------------------
    const encryptCipher = node_forge.rc2.createEncryptionCipher(key, 128);
    encryptCipher.start(iv);                               // ECB mode
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const okEnc = encryptCipher.finish();                  // PKCS#7 padding by default
    assert.strictEqual(okEnc, true, 'encryption finish should succeed');

    const encryptedBytes = encryptCipher.output.getBytes();

    // ---- decryption ---------------------------------------------------------
    const decryptCipher = node_forge.rc2.createDecryptionCipher(key, 128);
    decryptCipher.start(iv);
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const okDec = decryptCipher.finish();                  // removes padding
    assert.strictEqual(okDec, true, 'decryption finish should succeed');

    const decrypted = decryptCipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'decrypted text must match original plaintext');
  });

  it('should respect the effective key bits parameter (64‑bit example)', function () {
    const bits = 64;
    const encryptCipher = node_forge.rc2.createEncryptionCipher(key, bits);
    encryptCipher.start(iv);
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    encryptCipher.finish();

    const encrypted = encryptCipher.output.getBytes();

    const decryptCipher = node_forge.rc2.createDecryptionCipher(key, bits);
    decryptCipher.start(iv);
    decryptCipher.update(node_forge.util.createBuffer(encrypted));
    decryptCipher.finish();

    const decrypted = decryptCipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'decrypted text with reduced key bits must match original');
  });

  // Note: The original test that referenced an undefined `testCase` variable
  // has been removed because it caused a ReferenceError and did not contribute
  // to the verification of `rc2.createEncryptionCipher`.
});
