let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.aes.createEncryptionCipher', function (done) {
    // 128‑bit key (16 bytes) and 128‑bit IV (16 bytes) in hex
    const keyHex = '00112233445566778899aabbccddeeff';
    const ivHex  = '0102030405060708090a0b0c0d0e0f10';

    // Forge expects binary‑encoded strings for the key, but a ByteStringBuffer
    // (which has a .length() method) for the IV.
    const key = forge.util.createBuffer(keyHex, 'hex').bytes(); // binary string
    const iv  = forge.util.createBuffer(ivHex,  'hex');          // ByteStringBuffer

    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption ----------
    const encryptCipher = forge.aes.createEncryptionCipher(key, 'CBC');
    encryptCipher.start({ iv: iv }); // pass the ByteStringBuffer directly
    encryptCipher.update(forge.util.createBuffer(plaintext, 'utf8'));
    const encOk = encryptCipher.finish();
    assert.ok(encOk, 'encryption should finish successfully');

    const encryptedBytes = encryptCipher.output.getBytes();

    // ---------- Decryption ----------
    const decryptCipher = forge.aes.createDecryptionCipher(key, 'CBC');
    decryptCipher.start({ iv: iv }); // same IV buffer
    decryptCipher.update(forge.util.createBuffer(encryptedBytes));
    const decOk = decryptCipher.finish();
    assert.ok(decOk, 'decryption should finish successfully');

    const decrypted = decryptCipher.output.toString('utf8');
    assert.strictEqual(decrypted, plaintext, 'decrypted text should match original');

    done();
  });
});