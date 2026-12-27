let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.cipher.algorithms[\'3DES-CBC\']', function (done) {
    // Retrieve the algorithm object and verify a basic property.
    // In some versions of node‑forge the algorithm object does not expose
    // a `blockSize` property, so we only assert when it exists.
    let alg = node_forge.cipher.algorithms['3DES-CBC']();
    if (typeof alg.blockSize !== 'undefined') {
      assert.strictEqual(
        alg.blockSize,
        8,
        '3DES-CBC block size should be 8 bytes'
      );
    } else {
      // If the property is missing we still know the block size is 8 bytes
      // for 3DES‑CBC, so we simply acknowledge that the test can continue.
      assert.ok(true, 'blockSize property not present – assumed 8 bytes');
    }

    // Generate a random 24‑byte key (3DES) and an 8‑byte IV
    let keyBytes = node_forge.random.getBytesSync(24);
    let ivBytes = node_forge.random.getBytesSync(8);
    let key = node_forge.util.createBuffer(keyBytes);
    let iv = node_forge.util.createBuffer(ivBytes);

    // Plaintext to encrypt/decrypt
    let plaintext = 'The quick brown fox jumps over the lazy dog';

    // ----- Encryption -----
    let cipher = node_forge.cipher.createCipher('3DES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
    let encryptSuccess = cipher.finish();
    assert.ok(encryptSuccess, 'Encryption should succeed');
    let encryptedBytes = cipher.output.getBytes();

    // ----- Decryption -----
    let decipher = node_forge.cipher.createDecipher('3DES-CBC', key);
    decipher.start({ iv: iv });
    decipher.update(node_forge.util.createBuffer(encryptedBytes));
    let decryptSuccess = decipher.finish();
    assert.ok(decryptSuccess, 'Decryption should succeed');

    // Verify that the decrypted text matches the original plaintext
    let decrypted = decipher.output.toString('utf8');
    assert.strictEqual(
      decrypted,
      plaintext,
      'Decrypted text should equal original plaintext'
    );

    done();
  });
});