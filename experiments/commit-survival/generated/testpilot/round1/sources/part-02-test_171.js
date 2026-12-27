// test-node_forge-aes-cbc.js
const assert = require('assert');
const forge = require('node-forge');
const { describe, it } = require('mocha');

describe('test node_forge', function () {
  it('AES‑CBC encryption/decryption works correctly', function () {
    // ---- Prepare known key, IV and plaintext ----
    const key = forge.random.getBytesSync(16); // 128‑bit key
    const iv = forge.random.getBytesSync(16); // 128‑bit IV
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---- Encryption ----
    // Use the modern cipher API (forge.cipher.createCipher)
    const encryptCipher = forge.cipher.createCipher('AES-CBC', key);
    encryptCipher.start({ iv: iv });
    // Forge expects a ByteStringBuffer; specify UTF‑8 encoding for the string
    encryptCipher.update(forge.util.createBuffer(plaintext, 'utf8'));
    const encryptSuccess = encryptCipher.finish();
    assert.strictEqual(encryptSuccess, true, 'Encryption should finish successfully');

    // Get the raw encrypted bytes
    const encryptedBytes = encryptCipher.output.getBytes();

    // ---- Decryption ----
    const decryptCipher = forge.cipher.createDecipher('AES-CBC', key);
    decryptCipher.start({ iv: iv });
    // The encrypted data is raw binary, so use 'raw' encoding when creating the buffer
    decryptCipher.update(forge.util.createBuffer(encryptedBytes, 'raw'));
    const decryptSuccess = decryptCipher.finish();
    assert.strictEqual(decryptSuccess, true, 'Decryption should finish successfully');

    // Convert the decrypted buffer back to a string (UTF‑8)
    const decrypted = decryptCipher.output.toString();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');
  });
});