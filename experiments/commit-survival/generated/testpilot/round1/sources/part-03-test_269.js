let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.des.createDecryptionCipher', function(done) {
    // 8‑byte DES key (must be exactly 8 bytes)
    const key = node_forge.util.createBuffer('01234567');

    // Use CBC mode – node‑forge expects the mode name as a string, not the
    // mode object from `node_forge.cipher.modes`.
    const mode = 'CBC';

    // -----------------------------------------------------------------
    // Encrypt a known plaintext
    // -----------------------------------------------------------------
    const encryptCipher = node_forge.des.createEncryptionCipher(key, mode);
    const iv = node_forge.random.getBytesSync(8); // 8‑byte IV for CBC
    encryptCipher.start(iv);
    const plaintext = 'Hello, World!';               // test data
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    encryptCipher.finish();
    const encryptedBytes = encryptCipher.output.getBytes();

    // -----------------------------------------------------------------
    // Decrypt the ciphertext using the function under test
    // -----------------------------------------------------------------
    const decryptCipher = node_forge.des.createDecryptionCipher(key, mode);
    decryptCipher.start(iv);
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const finished = decryptCipher.finish();

    // Verify that decryption succeeded and the output matches the original
    assert.strictEqual(finished, true, 'Decryption should finish successfully');
    const decrypted = decryptCipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

    done();
  });
});