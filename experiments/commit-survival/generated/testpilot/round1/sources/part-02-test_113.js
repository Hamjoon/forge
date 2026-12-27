let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.algorithms[\'DES-ECB\']', function(done) {
    // Verify that the algorithm entry exists and is a function
    const Alg = node_forge.cipher.algorithms['DES-ECB'];
    assert.strictEqual(typeof Alg, 'function', 'DES-ECB algorithm should be a function');

    // Prepare a known 8‑byte key (DES uses 64‑bit keys)
    const keyBytes = '01234567'; // 8 ASCII characters = 8 bytes
    const key = node_forge.util.createBuffer(keyBytes);

    // Plain‑text to encrypt/decrypt
    const plaintext = 'HelloWorld';

    // ----- Encryption using DES‑ECB -----
    const encryptor = node_forge.cipher.createCipher('DES-ECB', key);
    encryptor.start(); // DES‑ECB does not need an IV
    encryptor.update(node_forge.util.createBuffer(plaintext));
    const encryptSuccess = encryptor.finish();
    assert.ok(encryptSuccess, 'Encryption should finish successfully');

    const ciphertext = encryptor.output.getBytes();

    // ----- Decryption using DES‑ECB -----
    const decryptor = node_forge.cipher.createDecipher('DES-ECB', key);
    decryptor.start();
    decryptor.update(node_forge.util.createBuffer(ciphertext));
    const decryptSuccess = decryptor.finish();
    assert.ok(decryptSuccess, 'Decryption should finish successfully');

    const decrypted = decryptor.output.getBytes();

    // Verify that the round‑trip yields the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

    done();
  });
});