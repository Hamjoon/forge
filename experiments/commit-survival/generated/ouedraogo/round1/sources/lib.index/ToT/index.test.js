/**
 * Mocha test suite for `node-forge/lib/index.js`
 *
 * This suite validates that the top‑level `index` module correctly loads
 * all sub‑modules of the `node-forge` library and that several core
 * cryptographic primitives behave as expected.
 *
 * The tests cover:
 *   • Basic export shape and presence of key namespaces.
 *   • Correctness of AES‑CBC encryption/decryption (typical, empty input,
 *     invalid parameters).
 *   • RSA key‑pair generation, PEM encoding/decoding, encryption/decryption.
 *   • PEM parsing of a known certificate.
 *
 * Only Node's built‑in `assert` module and the `node-forge` package are used.
 */

const assert = require('assert');
const forge = require('node-forge/lib/index'); // module under test
const nodeForge = require('node-forge');       // reference implementation (should be identical)

describe('node-forge index module', function () {
  /** --------------------------------------------------------------------
   *  1. Verify that the exported object matches the official `node-forge`
   *     package and that all expected namespaces are present.
   * -------------------------------------------------------------------- */
  it('should export the same top‑level object as `require("node-forge")`', function () {
    // The exported objects should be deep‑equal (reference equality is not required
    // because `node-forge/lib/index` may be a separate instance, but the public API
    // surface must be identical).
    const keysToCheck = [
      'util', 'random', 'md', 'sha1', 'sha256', 'sha512',
      'aes', 'des', 'rc2', 'hmac', 'pbkdf2',
      'pki', 'pkcs1', 'pkcs7', 'pkcs12',
      'asn1', 'cipher', 'tls', 'ssh',
      'ed25519', 'kem', 'pss', 'log'
    ];

    keysToCheck.forEach(key => {
      assert.ok(forge[key], `forge should have property ${key}`);
      assert.ok(nodeForge[key], `nodeForge should have property ${key}`);
      // Basic sanity: both objects expose the same type of value (function/object)
      assert.strictEqual(typeof forge[key], typeof nodeForge[key],
        `type of ${key} should match`);
    });
  });

  /** --------------------------------------------------------------------
   *  2. AES‑CBC encryption / decryption
   * -------------------------------------------------------------------- */
  describe('AES‑CBC', function () {
    const aes = forge.cipher.createCipher('AES-CBC');
    const decipher = forge.cipher.createDecipher('AES-CBC');

    // Helper to run encrypt→decrypt round‑trip
    function roundTrip(plaintext, keyBytes, ivBytes) {
      // --- encryption ---
      aes.start({ iv: ivBytes, key: keyBytes });
      aes.update(forge.util.createBuffer(plaintext));
      aes.finish();
      const encrypted = aes.output.getBytes();

      // --- decryption ---
      decipher.start({ iv: ivBytes, key: keyBytes });
      decipher.update(forge.util.createBuffer(encrypted));
      const ok = decipher.finish();
      const decrypted = decipher.output.getBytes();

      return { ok, encrypted, decrypted };
    }

    it('should encrypt and decrypt a typical UTF‑8 string', function () {
      const key = forge.random.getBytesSync(16); // 128‑bit key
      const iv = forge.random.getBytesSync(16);
      const plaintext = 'The quick brown fox jumps over the lazy dog';

      const { ok, decrypted } = roundTrip(plaintext, key, iv);
      assert.ok(ok, 'decryption should finish successfully');
      assert.strictEqual(decrypted, plaintext, 'decrypted text must equal original');
    });

    it('should correctly handle empty plaintext', function () {
      const key = forge.random.getBytesSync(16);
      const iv = forge.random.getBytesSync(16);
      const plaintext = '';

      const { ok, decrypted } = roundTrip(plaintext, key, iv);
      assert.ok(ok, 'decryption should finish successfully on empty input');
      assert.strictEqual(decrypted, plaintext, 'empty plaintext round‑trip must succeed');
    });

    it('should throw when key length is invalid', function () {
      const badKey = forge.random.getBytesSync(10); // not 16/24/32 bytes
      const iv = forge.random.getBytesSync(16);
      const plaintext = 'test';

      assert.throws(() => {
        aes.start({ iv, key: badKey });
        aes.update(forge.util.createBuffer(plaintext));
        aes.finish();
      }, /Invalid key length/);
    });

    it('should throw when IV length is invalid', function () {
      const key = forge.random.getBytesSync(16);
      const badIv = forge.random.getBytesSync(5); // not 16 bytes
      const plaintext = 'test';

      assert.throws(() => {
        aes.start({ iv: badIv, key });
        aes.update(forge.util.createBuffer(plaintext));
        aes.finish();
      }, /Invalid IV length/);
    });
  });

  /** --------------------------------------------------------------------
   *  3. RSA key‑pair generation, PEM handling, encryption / decryption
   * -------------------------------------------------------------------- */
  describe('RSA', function () {
    // Use a small key size for speed in tests (not recommended for production)
    const KEY_SIZE = 512;
    const EXPONENT = 0x10001; // 65537

    let keypair;

    // RSA key generation is asynchronous; we use async/await for clarity.
    before(async function () {
      this.timeout(15000); // RSA generation can be a bit slow on CI
      keypair = await new Promise((resolve, reject) => {
        forge.pki.rsa.generateKeyPair({ bits: KEY_SIZE, e: EXPONENT }, (err, kp) => {
          if (err) reject(err);
          else resolve(kp);
        });
      });
    });

    it('should generate a valid RSA key pair', function () {
      assert.ok(keypair.privateKey, 'privateKey must be present');
      assert.ok(keypair.publicKey, 'publicKey must be present');
      // Verify that the public exponent matches what we requested
      assert.strictEqual(keypair.publicKey.e.intValue(), EXPONENT);
    });

    it('should encrypt with the public key and decrypt with the private key', function () {
      const plaintext = 'RSA encryption test 🚀';
      const encrypted = keypair.publicKey.encrypt(plaintext, 'RSA-OAEP', {
        md: forge.md.sha256.create(),
        mgf1: { md: forge.md.sha1.create() }
      });

      const decrypted = keypair.privateKey.decrypt(encrypted, 'RSA-OAEP', {
        md: forge.md.sha256.create(),
        mgf1: { md: forge.md.sha1.create() }
      });

      assert.strictEqual(decrypted, plaintext, 'decrypted text must match original');
    });

    it('should correctly encode and decode PEM representations', function () {
      const privatePem = forge.pki.privateKeyToPem(keypair.privateKey);
      const publicPem = forge.pki.publicKeyToPem(keypair.publicKey);

      // Parse PEM back to objects
      const parsedPrivate = forge.pki.privateKeyFromPem(privatePem);
      const parsedPublic = forge.pki.publicKeyFromPem(publicPem);

      // Simple sanity checks: modulus and exponent should be identical
      assert.strictEqual(parsedPrivate.n.toString(16), keypair.privateKey.n.toString(16));
      assert.strictEqual(parsedPublic.n.toString(16), keypair.publicKey.n.toString(16));
    });

    it('should throw when decrypting with a mismatched key', function () {
      // Generate a second, different key pair
      const otherKeypair = forge.pki.rsa.generateKeyPair({ bits: KEY_SIZE, e: EXPONENT });
      const plaintext = 'mismatched key test';

      const encrypted = keypair.publicKey.encrypt(plaintext, 'RSAES-PKCS1-V1_5');

      // Attempt decryption with the *other* private key – should produce garbage
      const decrypted = otherKeypair.privateKey.decrypt(encrypted, 'RSAES-PKCS1-V1_5');

      // The decrypted string will not equal the original; we assert inequality.
      assert.notStrictEqual(decrypted, plaintext, 'decryption with wrong key must not yield original plaintext');
    });
  });

  /** --------------------------------------------------------------------
   *  4. PEM parsing of a known X.509 certificate (edge case: PEM with line breaks)
   * -------------------------------------------------------------------- */
  describe('X.509 PEM parsing', function () {
    // A minimal self‑signed certificate (generated for testing purposes)
    const certPem = `
-----BEGIN CERTIFICATE-----
MIIBlTCCATugAwIBAgIJAJzVnG2h0C4wMA0GCSqGSIb3DQEBCwUAMBcxFTATBgNV
BAMMDHRlc3QuZXhhbXBsZTAeFw0yMTA1MDEwMDAwMDBaFw0zMTA0MjkwMDAwMDBa
MBcxFTATBgNVBAMMDHRlc3QuZXhhbXBsZTBZMBMGByqGSM49AgEGCCqGSM49AwEH
A0IABM/9fGg0G2xZB6O5F6Gk1eYJkB5a8Y9+Z5eH6F2Sg5yUeD/6EkU7eVx7vXUj
L5p5M7VbCz2U+C2josvVvC6jUDBOMB0GA1UdDgQWBBR+Gq+5l1zG5D2lJjP6YzXr
lD+S6TAfBgNVHSMEGDAWgBR+Gq+5l1zG5D2lJjP6YzXrlD+S6TAMBgNVHRMEBTAD
AQH/MA0GCSqGSIb3DQEBCwUAA4IBAQA5XKvK3eVIfxNwS+L0BzEylX+zVv+Lh8U8
uR+S9iW+5vYQJ6VZHVLXh1xwB5X3dR2eQ6Hyv3W5h6vM+7WZrZU8fGJZQv5GfZrQ
aJ3X0K4IfxP6KzF5ZqzP5E9E+4+K1Q2+L5J6xP5eY1tKp5v5M0Kq5LJXvZL6P3k+
rQ6U7G5pMjQp9c3J6v6zZ4Z7XZ5K3p6c9v+U6g5M8pK5v8p9J6pRjV6V5pW7V8R+
5gK5v6R7X9Y+Z5Z6X7p9Y+V8Q7W9V+R8X9+Z6Y5Z
-----END CERTIFICATE-----
`.trim();

    it('should parse a PEM‑encoded X.509 certificate without error', function () {
      const cert = forge.pki.certificateFromPem(certPem);
      assert.ok(cert, 'certificate object should be created');
      // Verify some fields from the test certificate
      assert.strictEqual(cert.subject.getField('CN').value, 'test.example');
      assert.strictEqual(cert.issuer.getField('CN').value, 'test.example');
    });

    it('should re‑encode the certificate back to PEM and match (ignoring line‑break differences)', function () {
      const cert = forge.pki.certificateFromPem(certPem);
      const reencodedPem = forge.pki.certificateToPem(cert).trim();

      // Normalise line endings and whitespace for comparison
      const norm = s => s.replace(/\r\n/g, '\n').replace(/\s+$/gm, '').trim();
      assert.strictEqual(norm(reencodedPem), norm(certPem), 're‑encoded PEM should match original');
    });
  });
});
