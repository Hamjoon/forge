const assert = require('assert');
const node_forge = require('node-forge');

describe('pkcs1.decode_rsa_oaep', function () {
  // RSA key pair used for all tests
  let keyPair;

  // Common test data
  let message;
  let label;

  before(function () {
    // Generate a modest‑size RSA key pair (1024‑bit) once for the suite.
    // This is synchronous and fast enough for unit tests.
    keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 });
  });

  beforeEach(function () {
    // Reset test data before each test.
    message = 'The quick brown fox jumps over the lazy dog';
    label = 'OAEP label';
  });

  afterEach(function () {
    // Clean up per‑test variables (not strictly required but keeps the
    // environment tidy if more tests are added later).
    message = null;
    label = null;
  });

  after(function () {
    // Release the generated key pair.
    keyPair = null;
  });

  it('should correctly decode a message encoded with default OAEP (SHA‑1)', function () {
    // Encode using the default SHA‑1 digest with the public key.
    const em = node_forge.pkcs1.encode_rsa_oaep(keyPair.publicKey, message);
    // Decode using the private key and default options.
    const decoded = node_forge.pkcs1.decode_rsa_oaep(keyPair.privateKey, em);
    assert.strictEqual(decoded, message);
  });

  it('should correctly decode a message with a custom label and SHA‑256', function () {
    // Use SHA‑256 for both OAEP and MGF1.
    const sha256 = node_forge.md.sha256.create();

    const em = node_forge.pkcs1.encode_rsa_oaep(keyPair.publicKey, message, {
      label: label,
      md: sha256,
      mgf1: { md: sha256 }
    });

    const decoded = node_forge.pkcs1.decode_rsa_oaep(keyPair.privateKey, em, {
      label: label,
      md: sha256,
      mgf1: { md: sha256 }
    });

    assert.strictEqual(decoded, message);
  });

  it('should throw an error when the encoded message length is invalid', function () {
    const em = node_forge.pkcs1.encode_rsa_oaep(keyPair.publicKey, message);
    // Truncate the encoded message by one byte to make the length invalid.
    const truncated = em.slice(0, -1);

    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(keyPair.privateKey, truncated);
    }, /RSAES-OAEP encoded message length is invalid/);
  });

  it('should throw an error when OAEP padding is corrupted', function () {
    const em = node_forge.pkcs1.encode_rsa_oaep(keyPair.publicKey, message);
    // Corrupt a byte in the maskedDB portion (after the first byte and the seed).
    // Flip the first byte of the DB part by XOR‑ing with 0xFF.
    const mdLen = node_forge.md.sha1.create().digestLength; // default digest length
    const corrupted =
      em.substring(0, 1 + mdLen) + // 0x00 + maskedSeed unchanged
      String.fromCharCode(em.charCodeAt(1 + mdLen) ^ 0xFF) + // corrupt first DB byte
      em.substring(2 + mdLen); // rest unchanged

    assert.throws(() => {
      node_forge.pkcs1.decode_rsa_oaep(keyPair.privateKey, corrupted);
    }, /Invalid RSAES-OAEP padding/);
  });
});
