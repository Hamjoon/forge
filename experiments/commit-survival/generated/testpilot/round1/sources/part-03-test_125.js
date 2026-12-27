let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.BlockCipher.prototype.finish', function(done) {
    // Prepare a key and IV for AES-CBC (block size = 16 bytes)
    const key = node_forge.random.getBytesSync(16); // 128‑bit key
    const iv  = node_forge.random.getBytesSync(16); // 128‑bit IV

    // Plaintext that is NOT a multiple of the block size to force padding
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption ----------
    const encryptor = node_forge.cipher.createCipher('AES-CBC', key);
    encryptor.start({ iv: iv });
    encryptor.update(node_forge.util.createBuffer(plaintext));
    // `finish` performs PKCS#7 padding by default and returns a boolean
    const encFinished = encryptor.finish();
    assert.strictEqual(encFinished, true, 'Encryption finish should return true');

    const encrypted = encryptor.output.getBytes();
    // Ensure the ciphertext length is a multiple of the block size (16)
    assert.strictEqual(encrypted.length % 16, 0, 'Ciphertext length should be block‑aligned');

    // ---------- Decryption ----------
    const decryptor = node_forge.cipher.createDecipher('AES-CBC', key);
    decryptor.start({ iv: iv });
    decryptor.update(node_forge.util.createBuffer(encrypted));
    // `finish` removes padding and returns a boolean
    const decFinished = decryptor.finish();
    assert.strictEqual(decFinished, true, 'Decryption finish should return true');

    const decrypted = decryptor.output.getBytes();
    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

    done();
  });
});