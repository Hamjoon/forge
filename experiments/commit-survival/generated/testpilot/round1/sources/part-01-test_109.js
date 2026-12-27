let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.cipher.algorithms[\'AES-CBC\']', function (done) {
    // Retrieve the AES-CBC algorithm implementation
    let alg = node_forge.cipher.algorithms['AES-CBC']();

    // Basic sanity checks on the algorithm object
    assert.ok(alg, 'Algorithm object should be defined');

    // In Forge the block size lives on the underlying block‑cipher (alg.cipher)
    // rather than directly on the mode object.
    const blockSize = (alg.blockSize !== undefined) ? alg.blockSize
                      : (alg.cipher && alg.cipher.blockSize);
    assert.strictEqual(blockSize, 16, 'AES block size should be 16 bytes');

    assert.strictEqual(typeof alg.encrypt, 'function', 'encrypt should be a function');
    assert.strictEqual(typeof alg.decrypt, 'function', 'decrypt should be a function');

    // Verify that the algorithm can actually encrypt and decrypt data
    // using the high‑level Forge cipher API (which internally uses the algorithm)
    let key = node_forge.random.getBytesSync(16); // 128‑bit key
    let iv = node_forge.random.getBytesSync(16);  // 128‑bit IV
    let plaintext = 'The quick brown fox jumps over the lazy dog';

    // Encrypt
    let cipher = node_forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
    let encryptOk = cipher.finish();
    assert.ok(encryptOk, 'Encryption should finish successfully');
    let encrypted = cipher.output.getBytes();

    // Decrypt
    let decipher = node_forge.cipher.createDecipher('AES-CBC', key);
    decipher.start({ iv: iv });
    decipher.update(node_forge.util.createBuffer(encrypted));
    let decryptOk = decipher.finish();
    assert.ok(decryptOk, 'Decryption should finish successfully');
    let decrypted = decipher.output.toString('utf8');

    // The decrypted text must match the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original');

    done();
  });
});