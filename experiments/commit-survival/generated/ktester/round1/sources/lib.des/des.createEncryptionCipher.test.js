const assert = require('assert');
const node_forge = require('node-forge');

const forge = node_forge;

// shared test data
const key = '01234567'; // 8‑byte (64‑bit) key
// Create an 8‑byte IV and keep it as a raw byte string (not a Forge buffer)
const iv = node_forge.util.createBuffer('12345678', 'raw').getBytes(); // 8‑byte IV for CBC
const plaintext = 'OpenAI!!'; // 8‑byte block (DES works on 8‑byte blocks)

// helper to encrypt using the deprecated API
function encryptWithDeprecated(mode, ivBytes) {
  const cipher = node_forge.des.createEncryptionCipher(key, mode);
  // start the cipher – for ECB iv is ignored (null), for CBC we pass the IV bytes
  cipher.start(ivBytes);
  cipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
  cipher.finish();
  return cipher.output.getBytes();
}

// helper to encrypt using the modern API
function encryptWithModern(algo, ivBytes) {
  const cipher = node_forge.cipher.createCipher(algo, key);
  cipher.start({ iv: ivBytes });
  cipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
  cipher.finish();
  return cipher.output.getBytes();
}

describe('des.createEncryptionCipher', function () {
  it('should create a functional ECB cipher', function () {
    const outDeprecated = encryptWithDeprecated('ECB', null);
    const outModern = encryptWithModern('DES-ECB', null);
    assert.strictEqual(outDeprecated, outModern, 'ECB encryption results differ');
  });

  it('should default to CBC mode when mode is omitted', function () {
    // Using the deprecated function without specifying a mode
    const outDeprecated = encryptWithDeprecated(undefined, iv);
    const outModern = encryptWithModern('DES-CBC', iv);
    assert.strictEqual(outDeprecated, outModern, 'Default CBC encryption results differ');
  });

  it('should create a functional CBC cipher when mode is explicitly set', function () {
    const outDeprecated = encryptWithDeprecated('CBC', iv);
    const outModern = encryptWithModern('DES-CBC', iv);
    assert.strictEqual(outDeprecated, outModern, 'CBC encryption results differ');
  });

  it('returns a cipher object with the expected API', function () {
    const cipher = node_forge.des.createEncryptionCipher(key, 'ECB');
    // The cipher should expose the standard methods
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
    // The output buffer should be initially undefined / null
    assert.ok(cipher.output === undefined || cipher.output === null);
  });
});
