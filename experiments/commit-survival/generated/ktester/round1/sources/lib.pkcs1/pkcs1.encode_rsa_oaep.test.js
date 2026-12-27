const assert = require('assert');
const node_forge = require('node-forge');

describe('pkcs1.encode_rsa_oaep', function () {
  // RSA key (public or private – only n and e are required)
  let key;
  // Message and options used by the tests
  let message;
  let options;

  /**
   * Generate a modest RSA key pair once for the whole suite.
   * 512‑bit keys are sufficient for exercising the OAEP encoding logic
   * while keeping the test fast.
   */
  before(function () {
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    // encode_rsa_oaep only needs the modulus (n) and exponent (e);
    // either the public or private key works.
    key = keypair.publicKey;
  });

  /**
   * Prepare a fresh message and deterministic OAEP seed before each test.
   * Using a deterministic seed makes the output reproducible, which is
   * helpful for assertions that depend on the length of the encoded block.
   */
  beforeEach(function () {
    message = 'hello world';

    // Create a SHA‑1 digest to obtain the required seed length.
    const md = node_forge.md.sha1.create();
    const seed = node_forge.random.getBytesSync(md.digestLength);
    options = { seed };
  });

  /**
   * Reset mutable variables after each test to avoid cross‑test leakage.
   */
  afterEach(function () {
    message = null;
    options = null;
  });

  /**
   * Clean up the generated key after the suite finishes.
   */
  after(function () {
    key = null;
  });

  it('encodes a short message without throwing', function () {
    const encoded = node_forge.pkcs1.encode_rsa_oaep(key, message, options);
    // The encoded block must be exactly the size of the RSA modulus in bytes.
    const keyLength = Math.ceil(key.n.bitLength() / 8);
    assert.strictEqual(encoded.length, keyLength);
  });

  it('throws when the message is too long for the key', function () {
    // Compute the maximum permissible message length for the current key.
    const md = node_forge.md.sha1.create();
    const maxLength = Math.ceil(key.n.bitLength() / 8) - 2 * md.digestLength - 2;

    // Build a message that exceeds the limit by one byte.
    const longMessage = 'a'.repeat(maxLength + 1);

    assert.throws(
      () => node_forge.pkcs1.encode_rsa_oaep(key, longMessage),
      /RSAES-OAEP input message length is too long/
    );
  });
});
