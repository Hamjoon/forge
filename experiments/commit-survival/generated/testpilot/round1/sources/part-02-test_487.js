let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.rc2.createDecryptionCipher', function (done) {
    // Fixed key and IV for reproducibility
    const key = node_forge.util.createBuffer('00112233445566778899aabbccddeeff', 'hex');
    const iv  = node_forge.util.createBuffer('0102030405060708', 'hex');

    // Plaintext to encrypt/decrypt
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption ----------
    // RC2 needs the effective key size (bits). 128‑bit key => bits: 128
    const encryptCipher = node_forge.rc2.createEncryptionCipher(key, { bits: 128 });
    encryptCipher.start(iv);
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    encryptCipher.finish();

    // Capture the encrypted bytes
    const encryptedBytes = encryptCipher.output.getBytes();

    // ---------- Decryption ----------
    const decryptCipher = node_forge.rc2.createDecryptionCipher(key, { bits: 128 });
    decryptCipher.start(iv);
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const finished = decryptCipher.finish();

    // Verify decryption succeeded and output matches original plaintext
    assert.ok(finished, 'Decryption should finish successfully');
    const decrypted = decryptCipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

    done();
  });
});