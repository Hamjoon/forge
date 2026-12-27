let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.cbc.prototype.decrypt', function(done) {
    // ----- Setup ----- //
    // 128‑bit key and IV (hex strings for reproducibility)
    const key = node_forge.util.createBuffer('00112233445566778899aabbccddeeff', 'hex');
    const iv  = node_forge.util.createBuffer('0102030405060708090a0b0c0d0e0f10', 'hex');

    // Plaintext must be a multiple of the block size (16 bytes for AES)
    const plaintext = 'TestMessage1234'; // exactly 16 bytes

    // ----- Encrypt with the high‑level API ----- //
    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(node_forge.util.createBuffer(plaintext));
    const encOk = cipher.finish();
    assert.strictEqual(encOk, true, 'encryption should finish successfully');
    const ciphertext = cipher.output.getBytes();

    // ----- Decrypt using the low‑level CBC mode method ----- //
    const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
    // Initialise the CBC mode (sets internal IV / previous block)
    decipher.start({ iv: iv });

    // Input and output buffers for the low‑level decrypt call
    const inputBuf  = node_forge.util.createBuffer(ciphertext);
    const outputBuf = node_forge.util.createBuffer();

    // Directly invoke the prototype method under test
    const result = decipher.mode.decrypt(inputBuf, outputBuf, true);
    // The method always returns true (or early‑exit true), verify that path was taken
    assert.strictEqual(result, true, 'CBC decrypt should return true');

    // Verify that the decrypted bytes match the original plaintext
    const recovered = outputBuf.getBytes();
    assert.strictEqual(recovered, plaintext, 'decrypted text should equal original plaintext');

    done();
  });
});