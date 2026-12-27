let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.cbc.prototype.decrypt', function(done) {
    // ----- Setup ----- //
    // 16‑byte key and IV (hex encoded)
    const key = node_forge.util.createBuffer('00112233445566778899aabbccddeeff', 'hex');
    const iv  = node_forge.util.createBuffer('0102030405060708090a0b0c0d0e0f10', 'hex');

    // Plaintext must be exactly one AES block (16 bytes) for this simple test
    const plainText = '1234567890abcdef'; // 16 ASCII characters = 16 bytes
    const plainBuf  = node_forge.util.createBuffer(plainText, 'utf8');

    // ----- Encrypt using the high‑level API (to obtain a known‑good ciphertext) ----- //
    const encryptor = node_forge.cipher.createCipher('AES-CBC', key);
    encryptor.start({ iv: iv });
    encryptor.update(plainBuf);
    encryptor.finish();
    const encrypted = encryptor.output; // ByteBuffer containing the ciphertext

    // ----- Decrypt using the low‑level CBC mode `decrypt` method ----- //
    // The CBC `decrypt` method consumes the input buffer, so we give it a fresh copy
    const input  = node_forge.util.createBuffer(encrypted.getBytes());
    const output = node_forge.util.createBuffer();

    // Use the low‑level CBC mode directly (instead of the high‑level Decipher)
    const cbc = new node_forge.cipher.modes.cbc(key, iv);
    cbc.decrypt(input, output);   // no padding handling – our test data is a single block

    // ----- Verify ----- //
    const decrypted = output.getBytes(); // should be the original plaintext
    assert.strictEqual(decrypted, plainText);
    done();
  });
});