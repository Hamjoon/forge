let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test AES‑CBC encryption/decryption with forge.cipher API', function (done) {
    // -------------------------------------------------
    // Arrange: deterministic key, IV and plaintext
    // -------------------------------------------------
    const key = forge.util.createBuffer('00112233445566778899aabbccddeeff', 'hex'); // 16‑byte AES‑128 key
    const iv  = forge.util.createBuffer('0102030405060708090a0b0c0d0e0f10', 'hex'); // 16‑byte IV
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // -------------------------------------------------
    // Act: encrypt using forge.cipher.createCipher (AES‑CBC)
    // -------------------------------------------------
    const encryptCipher = forge.cipher.createCipher('AES-CBC', key);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(forge.util.createBuffer(plaintext, 'utf8'));
    const encryptSuccess = encryptCipher.finish();
    assert.strictEqual(encryptSuccess, true, 'Encryption should finish successfully');

    const encryptedBytes = encryptCipher.output.getBytes();

    // -------------------------------------------------
    // Act: decrypt using forge.cipher.createDecipher (AES‑CBC)
    // -------------------------------------------------
    const decryptCipher = forge.cipher.createDecipher('AES-CBC', key);
    decryptCipher.start({ iv: iv });
    decryptCipher.update(forge.util.createBuffer(encryptedBytes, 'raw'));
    const decryptSuccess = decryptCipher.finish();
    assert.strictEqual(decryptSuccess, true, 'Decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();

    // -------------------------------------------------
    // Assert: decrypted text matches original plaintext
    // -------------------------------------------------
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

    done();
  });
});