let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.rc2.startEncrypting', function(done) {
    // Prepare key, IV and plaintext
    const key = node_forge.random.getBytesSync(16); // 128‑bit key
    const iv = node_forge.random.getBytesSync(8);   // RC2 block size is 8 bytes
    const plaintext = 'Hello, RC2!';

    // Capture the output produced by the cipher.start call
    const outputChunks = [];
    const outputFn = function(bytes) {
      outputChunks.push(bytes);
    };

    // Create the encryption cipher using the function under test
    const cipher = node_forge.rc2.startEncrypting(key, iv, outputFn);
    // Feed the plaintext into the cipher
    cipher.update(node_forge.util.createBuffer(plaintext));
    // Finalize encryption
    cipher.finish();

    // Assemble the ciphertext from the captured output
    const ciphertext = outputChunks.join('');

    // Decrypt the ciphertext to verify correctness
    const decipher = node_forge.rc2.createDecryptionCipher(key, 128);
    decipher.start(iv);
    decipher.update(node_forge.util.createBuffer(ciphertext));
    const ok = decipher.finish();

    // Ensure decryption succeeded and matches the original plaintext
    assert.ok(ok, 'Decryption should finish successfully');
    const decrypted = decipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

    done();
  });
});