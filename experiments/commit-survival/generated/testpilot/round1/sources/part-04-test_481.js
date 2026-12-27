let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.rc2.createEncryptionCipher', function (done) {
    // ----- deterministic key, IV and plaintext -----
    const keyStr = '0123456789abcdef';          // 16‑byte (128‑bit) key
    const ivStr  = '12345678';                  // 8‑byte IV (RC2 block size)
    const bits   = 128;                         // effective key size
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // Convert strings to Forge byte buffers (raw binary)
    const key = forge.util.createBuffer(keyStr, 'raw');
    const iv  = forge.util.createBuffer(ivStr,  'raw');

    // ------------------- ENCRYPT -------------------
    const encryptCipher = forge.rc2.createEncryptionCipher(key, bits);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(forge.util.createBuffer(plaintext, 'utf8'));
    encryptCipher.finish();

    // Encrypted data as a raw binary string
    const encrypted = encryptCipher.output.getBytes();

    // ------------------- DECRYPT -------------------
    const decryptCipher = forge.rc2.createDecryptionCipher(key, bits);
    decryptCipher.start({ iv: iv });
    decryptCipher.update(forge.util.createBuffer(encrypted, 'raw'));
    decryptCipher.finish();

    // Decrypted data (UTF‑8 string)
    const decrypted = forge.util.decodeUtf8(decryptCipher.output.getBytes());

    // Verify that decryption yields the original plaintext
    assert.strictEqual(decrypted, plaintext);
    done();
  });
});