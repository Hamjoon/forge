let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.cipher.modes.cfb.prototype.decrypt', function (done) {
    const forge = node_forge;

    // -----------------------------------------------------------------
    // 1. Prepare key, IV and plaintext (all deterministic, no external I/O)
    // -----------------------------------------------------------------
    // forge.util.createBuffer returns a ByteStringBuffer, but the high‑level
    // API expects raw binary strings for key/iv, so we extract the bytes.
    const key = forge.util.createBuffer('00112233445566778899aabbccddeeff', 'hex').getBytes(); // 16‑byte AES‑128 key
    const iv  = forge.util.createBuffer('0102030405060708090a0b0c0d0e0f10', 'hex').getBytes(); // 16‑byte IV
    const plaintext = forge.util.createBuffer('Hello, world! This is a test.', 'utf8');

    // -----------------------------------------------------------------
    // 2. Encrypt the plaintext using the high‑level API (to obtain ciphertext)
    // -----------------------------------------------------------------
    const cipher = forge.cipher.createCipher('AES-CFB', key);
    cipher.start({ iv: iv });
    cipher.update(plaintext);
    cipher.finish();

    // `cipher.output` is a ByteStringBuffer – copy its bytes into a new buffer
    const encrypted = forge.util.createBuffer(cipher.output.getBytes());

    // -----------------------------------------------------------------
    // 3. Decrypt the ciphertext using the low‑level mode.decrypt method
    // -----------------------------------------------------------------
    const decipher = forge.cipher.createDecipher('AES-CFB', key);
    decipher.start({ iv: iv });                     // initialise internal state
    const input = forge.util.createBuffer(encrypted.getBytes());
    const output = forge.util.createBuffer();

    // `finish` flag set to true – we are processing the final chunk
    decipher.mode.decrypt(input, output, true);

    // -----------------------------------------------------------------
    // 4. Verify that the decrypted output matches the original plaintext
    // -----------------------------------------------------------------
    assert.strictEqual(
      output.getBytes(),
      plaintext.getBytes(),
      'Decrypted data should be identical to the original plaintext'
    );

    // -----------------------------------------------------------------
    // 5. Edge case: empty input should return true and leave output untouched
    // -----------------------------------------------------------------
    const emptyDecipher = forge.cipher.createDecipher('AES-CFB', key);
    emptyDecipher.start({ iv: iv });
    const emptyInput = forge.util.createBuffer('');
    const emptyOutput = forge.util.createBuffer('unchanged');
    const ret = emptyDecipher.mode.decrypt(emptyInput, emptyOutput, true);
    assert.strictEqual(ret, true, 'Decrypt should return true for empty input');
    assert.strictEqual(
      emptyOutput.getBytes(),
      'unchanged',
      'Output buffer must remain unchanged for empty input'
    );

    done();
  });
});