let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.cipher.modes.cbc.prototype.decrypt', function (done) {
    // Generate a random 128‑bit key and IV.
    const key = node_forge.random.getBytesSync(16);
    const iv = node_forge.random.getBytesSync(16);
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encrypt with the public API ----------
    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(node_forge.util.createBuffer(plaintext));
    const encryptOk = cipher.finish();
    assert.strictEqual(encryptOk, true, 'Encryption should succeed');
    const encrypted = cipher.output; // a forge buffer

    // ---------- Decrypt with the public API ----------
    const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
    decipher.start({ iv: iv });
    decipher.update(encrypted);
    const decryptOk = decipher.finish();
    assert.strictEqual(decryptOk, true, 'Decryption should succeed');
    const decrypted = decipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text must match original');

    // ---------- Directly test the internal CBC decrypt method ----------
    // Create a fresh CBC mode instance (the constructor expects the key).
    const cbcMode = new node_forge.cipher.modes.cbc(key);

    // The internal method consumes the input buffer, so clone it.
    // `encrypted.clone()` is not available in some versions of node‑forge,
    // so we recreate a fresh buffer from the encrypted bytes.
    const inputClone = node_forge.util.createBuffer(encrypted.getBytes());

    const outputBuffer = node_forge.util.createBuffer();
    const internalOk = cbcMode.decrypt(inputClone, outputBuffer, true);
    assert.strictEqual(internalOk, true, 'Internal CBC decrypt should succeed');
    assert.strictEqual(outputBuffer.getBytes(), plaintext, 'Internal decrypt output must match original');

    done();
  });
});