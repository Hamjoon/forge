let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.cfb.prototype.decrypt', function(done) {
    const forge = node_forge;

    // ----- Setup key, iv and plaintext (non‑multiple of block size) -----
    const key = forge.random.getBytesSync(16); // AES‑128
    const iv = forge.random.getBytesSync(16);
    const plaintext = 'This is 20 bytes!!'; // 18 bytes → triggers partial block handling

    // ----- Encrypt with AES‑CFB (normal high‑level API) -----
    const encryptor = forge.cipher.createCipher('AES-CFB', key);
    encryptor.start({ iv: iv });
    encryptor.update(forge.util.createBuffer(plaintext));
    encryptor.finish();
    const encrypted = encryptor.output.getBytes();

    // ----- 1️⃣ Zero‑length input test (should return true, no output) -----
    const zeroDecipher = forge.cipher.createDecipher('AES-CFB', key);
    zeroDecipher.start({ iv: iv });
    const zeroInput = forge.util.createBuffer(''); // empty buffer
    const zeroOutput = forge.util.createBuffer();
    const zeroResult = zeroDecipher.mode.decrypt(zeroInput, zeroOutput, true);
    assert.strictEqual(zeroResult, true, 'Decrypt with empty input should return true');
    assert.strictEqual(zeroOutput.length(), 0, 'Output buffer should stay empty for empty input');

    // ----- 2️⃣ Full decryption using the internal CFB decrypt method -----
    const decipher = forge.cipher.createDecipher('AES-CFB', key);
    decipher.start({ iv: iv });

    // Prepare buffers for the internal mode call
    const inputBuf = forge.util.createBuffer(encrypted);
    const outputBuf = forge.util.createBuffer();

    // Call the low‑level decrypt implementation directly
    decipher.mode.decrypt(inputBuf, outputBuf, true);

    // The output should match the original plaintext
    const decrypted = outputBuf.getBytes();
    assert.strictEqual(decrypted, plaintext, 'Decrypted data must equal original plaintext');

    done();
  });
});