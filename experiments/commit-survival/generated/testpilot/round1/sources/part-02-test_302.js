let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.des.startDecrypting', function(done) {
    // Prepare key, IV and plaintext
    const key = node_forge.util.createBuffer('01234567', 'raw'); // 8‑byte DES key
    const iv = node_forge.util.createBuffer('12345678', 'raw'); // 8‑byte IV for CBC
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encrypt using the standard Forge cipher API ----------
    const encryptCipher = node_forge.cipher.createCipher('DES-CBC', key);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
    encryptCipher.finish();
    const encrypted = encryptCipher.output; // Buffer containing ciphertext

    // ---------- Decrypt using the function under test ----------
    // startDecrypting returns a cipher object already configured for decryption
    const decryptCipher = node_forge.des.startDecrypting(key, iv);
    decryptCipher.update(encrypted);
    decryptCipher.finish();
    const decrypted = decryptCipher.output; // Buffer containing recovered plaintext

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted.toString(), plaintext);

    // ---------- Additional check: default mode (ECB) when IV is omitted ----------
    // Encrypt in ECB mode (no IV)
    const ecbEncrypt = node_forge.cipher.createCipher('DES-ECB', key);
    ecbEncrypt.start(); // no IV for ECB
    ecbEncrypt.update(node_forge.util.createBuffer(plaintext, 'utf8'));
    ecbEncrypt.finish();
    const ecbEncrypted = ecbEncrypt.output;

    // Decrypt using startDecrypting without an IV (should default to ECB)
    // NOTE: we *omit* the IV argument entirely – passing `null` triggers
    // Forge's IV‑length validation and throws an error.
    const ecbDecrypt = node_forge.des.startDecrypting(key);
    ecbDecrypt.update(ecbEncrypted);
    ecbDecrypt.finish();
    const ecbDecrypted = ecbDecrypt.output;

    assert.strictEqual(ecbDecrypted.toString(), plaintext);

    done();
  });
});