// test-node_forge-des.js
let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge'); // use the conventional name for clarity

describe('test node_forge', function () {
  it('test node-forge.des.startDecrypting', function (done) {
    // ----- 8‑byte DES key and IV (binary strings) -----
    // `forge.des.startEncrypting/Decrypting` expects raw binary strings,
    // not a ByteBuffer. Supplying plain strings of length 8 works.
    const key = '01234567'; // 8‑byte key
    const iv  = '12345678'; // 8‑byte IV

    // Plaintext to encrypt/decrypt (any length – padding is applied automatically)
    const plaintext = 'HelloWorld!';

    // ---------- Encryption ----------
    // Create the encryptor (CBC mode is the default)
    const encryptor = forge.des.startEncrypting(key, iv);
    // Feed the plaintext (as a ByteBuffer) into the encryptor
    encryptor.update(forge.util.createBuffer(plaintext));
    // Finalize encryption
    const encryptFinished = encryptor.finish();
    assert.strictEqual(encryptFinished, true, 'Encryption should finish successfully');

    // The encrypted data is stored in encryptor.output (a ByteBuffer)
    const encrypted = encryptor.output;

    // ---------- Decryption ----------
    // Create the decryptor with the same key and IV
    const decryptor = forge.des.startDecrypting(key, iv);
    // Feed the encrypted data into the decryptor
    decryptor.update(encrypted);
    // Finalize decryption
    const decryptFinished = decryptor.finish();
    assert.strictEqual(decryptFinished, true, 'Decryption should finish successfully');

    // Retrieve the decrypted plaintext as a binary string
    const decrypted = decryptor.output.getBytes();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

    done();
  });
});