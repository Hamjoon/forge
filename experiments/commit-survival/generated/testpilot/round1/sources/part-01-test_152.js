let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.cipher.modes.cfb.start and error handling', function (done) {
    // Prepare a key and IV (AES block size is 16 bytes)
    const key = forge.random.getBytesSync(16);
    const iv = forge.random.getBytesSync(16);

    // -----------------------------------------------------------------
    // 1. Verify that a cipher can be started with a valid IV and works
    // -----------------------------------------------------------------
    const cipher = forge.cipher.createCipher('AES-CFB', key);
    // should not throw
    cipher.start({ iv: iv });

    // encrypt a short piece of data
    const plaintext = 'Hello, node‑forge CFB!';
    cipher.update(forge.util.createBuffer(plaintext));
    cipher.finish();

    const encryptedBytes = cipher.output.getBytes();

    // decrypt the data with the same key/IV and verify we get the original text
    const decipher = forge.cipher.createDecipher('AES-CFB', key);
    decipher.start({ iv: iv });
    decipher.update(forge.util.createBuffer(encryptedBytes));
    decipher.finish();

    const decrypted = decipher.output.toString();
    assert.strictEqual(
      decrypted,
      plaintext,
      'Decrypted text should match the original plaintext'
    );

    // -----------------------------------------------------------------
    // 2. Verify that calling start without an IV throws the expected error
    // -----------------------------------------------------------------
    const cipherNoIv = forge.cipher.createCipher('AES-CFB', key);
    assert.throws(
      () => {
        // Missing iv – the library should reject this
        cipherNoIv.start({});
      },
      /Invalid IV parameter/,
      'Missing IV should throw "Invalid IV parameter."'
    );

    done();
  });
});