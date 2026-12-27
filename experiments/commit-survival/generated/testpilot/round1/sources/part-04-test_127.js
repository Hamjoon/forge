// test-node_forge-cipher.js
let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // <-- use a single namespace for clarity

describe('test node_forge', function () {
  it('test forge.cipher.createCipher (AES‑CBC)', function (done) {
    // ----- Deterministic key & IV (binary strings) -----
    // forge.util.createBuffer returns a ByteStringBuffer; we need the raw
    // binary string for the cipher API, so we call .getBytes().
    const key = forge.util.createBuffer('0123456789abcdef').getBytes(); // 16‑byte key
    const iv  = forge.util.createBuffer('fedcba9876543210').getBytes(); // 16‑byte IV

    // Plaintext to encrypt
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ------------------- Encryption -------------------
    const cipher = forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(forge.util.createBuffer(plaintext));
    const encryptFinished = cipher.finish();
    assert.ok(encryptFinished, 'Cipher should finish successfully');

    const encryptedBytes = cipher.output.getBytes();

    // ------------------- Decryption -------------------
    const decipher = forge.cipher.createDecipher('AES-CBC', key);
    decipher.start({ iv: iv });
    decipher.update(forge.util.createBuffer(encryptedBytes));
    const decryptFinished = decipher.finish();
    assert.ok(decryptFinished, 'Decipher should finish successfully');

    const decrypted = decipher.output.toString();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original plaintext');

    done();
  });
});