let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.aes.startEncrypting', function(done) {
    // Arrange: create a deterministic key, IV and plaintext
    const key = node_forge.util.createBuffer('00112233445566778899aabbccddeeff', 'hex'); // 16‑byte AES‑128 key
    const iv  = node_forge.util.createBuffer('0102030405060708090a0b0c0d0e0f10', 'hex'); // 16‑byte IV
    const mode = node_forge.cipher.modes.cbc; // CBC mode
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // Act: encrypt using startEncrypting
    const encryptCipher = node_forge.aes.startEncrypting(
      key,
      iv,
      node_forge.util.createBuffer(),
      mode
    );
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const encryptSuccess = encryptCipher.finish();
    assert.strictEqual(encryptSuccess, true, 'Encryption should finish successfully');

    const encryptedBytes = encryptCipher.output.getBytes();

    // Act: decrypt using startDecrypting (the counterpart)
    const decryptCipher = node_forge.aes.startDecrypting(
      key,
      iv,
      node_forge.util.createBuffer(),
      mode
    );
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const decryptSuccess = decryptCipher.finish();
    assert.strictEqual(decryptSuccess, true, 'Decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();

    // Assert: decrypted text matches original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

    done();
  });
});