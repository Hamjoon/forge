let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.gcm.prototype.start', function(done) {
    // 1. Verify that start throws when required iv is missing
    const key = node_forge.random.getBytesSync(16);
    const cipherNoIv = node_forge.cipher.createCipher('AES-GCM', key);
    let threw = false;
    try {
      cipherNoIv.start({}); // missing iv should cause an error
    } catch (e) {
      threw = true;
    }
    assert.strictEqual(threw, true, 'start should throw when iv is not provided');

    // 2. Perform a full encrypt/decrypt cycle using start with proper options
    const iv = node_forge.random.getBytesSync(12); // typical GCM IV length
    const plaintext = 'Hello World! This is a test of GCM mode.';
    const additionalData = 'aad-data';

    // Encryption
    const cipher = node_forge.cipher.createCipher('AES-GCM', key);
    cipher.start({
      iv: iv,
      additionalData: additionalData,
      tagLength: 128 // default, but explicit for clarity
    });
    cipher.update(node_forge.util.createBuffer(plaintext));
    const finishedEnc = cipher.finish();
    assert.strictEqual(finishedEnc, true, 'Encryption should finish successfully');

    const encrypted = cipher.output.getBytes();
    const tag = cipher.mode.tag.getBytes(); // authentication tag

    // Decryption
    const decipher = node_forge.cipher.createDecipher('AES-GCM', key);
    decipher.start({
      iv: iv,
      additionalData: additionalData,
      tag: tag
    });
    decipher.update(node_forge.util.createBuffer(encrypted));
    const finishedDec = decipher.finish();
    assert.strictEqual(finishedDec, true, 'Decryption should finish successfully');

    const decrypted = decipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original plaintext');

    done();
  });
});