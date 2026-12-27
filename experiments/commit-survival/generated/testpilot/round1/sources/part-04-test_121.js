let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.algorithms[\'3DES-CBC\']', function(done) {
    // Prepare a 24‑byte (192‑bit) 3DES key and an 8‑byte IV.
    const keyHex = '0123456789abcdeffedcba98765432100123456789abcdef';
    const ivHex  = 'a1b2c3d4e5f60708';
    const key = node_forge.util.hexToBytes(keyHex);
    const iv  = node_forge.util.hexToBytes(ivHex);

    // Plaintext to encrypt.
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // --- Encryption ---------------------------------------------------------
    const encryptCipher = node_forge.cipher.createCipher('3DES-CBC', key);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
    const finishedEnc = encryptCipher.finish();
    assert.strictEqual(finishedEnc, true, 'Encryption should finish successfully');

    const encrypted = encryptCipher.output.getBytes();

    // --- Decryption ---------------------------------------------------------
    const decryptCipher = node_forge.cipher.createDecipher('3DES-CBC', key);
    decryptCipher.start({ iv: iv });
    decryptCipher.update(node_forge.util.createBuffer(encrypted));
    const finishedDec = decryptCipher.finish();
    assert.strictEqual(finishedDec, true, 'Decryption should finish successfully');

    const decrypted = decryptCipher.output.toString('utf8');

    // Verify that the decrypted text matches the original plaintext.
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

    // Additionally, verify that the algorithm constructor returns an object.
    const alg = node_forge.cipher.algorithms['3DES-CBC']();
    assert.ok(alg, 'Algorithm instance should be truthy');
    assert.strictEqual(typeof alg, 'object', 'Algorithm instance should be an object');

    done();
  });
});