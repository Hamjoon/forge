/**
 * Mocha test suite for the `pki` module (node-forge/lib/pki).
 *
 * Exported functions (signatures):
 * -------------------------------------------------
 * pki.pemToDer(pem)                                   -> Buffer
 * pki.privateKeyFromPem(pem)                          -> PrivateKey
 * pki.privateKeyToPem(key, maxline = 64)              -> String (PEM)
 * pki.privateKeyInfoToPem(pkiAsn1, maxline = 64)      -> String (PEM)
 *
 * The tests below cover:
 *   • Basic successful usage of each function.
 *   • Edge‑case handling and expected exceptions.
 *
 * NOTE: The test file must be run with Mocha (e.g. `npx mocha pki.test.js`).
 */

const assert = require('assert');
const forge = require('node-forge');               // full forge namespace
const pki = require('node-forge/lib/pki');         // module under test

describe('pki module – exported functions', function () {
  // -----------------------------------------------------------------
  // Helper: generate a small RSA key pair once for the whole suite.
  // -----------------------------------------------------------------
  let rsaKeyPair;
  before(function () {
    // generate a 512‑bit RSA key pair synchronously (fast for tests)
    rsaKeyPair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    assert(rsaKeyPair.privateKey, 'Private key should be generated');
  });

  // -----------------------------------------------------------------
  // 1. pki.pemToDer
  // -----------------------------------------------------------------
  describe('#pemToDer()', function () {
    it('should convert a regular PEM (RSA PRIVATE KEY) to DER correctly', function () {
      const pem = pki.privateKeyToPem(rsaKeyPair.privateKey);
      const derBuffer = pki.pemToDer(pem);
      // DER buffer should be a forge.util.ByteStringBuffer
      assert(derBuffer && typeof derBuffer.getBytes === 'function');
      // Convert back to PEM and compare bodies
      const regeneratedPem = forge.pem.encode({
        type: 'RSA PRIVATE KEY',
        body: derBuffer.getBytes()
      });
      assert.strictEqual(regeneratedPem, pem);
    });

    it('should throw when the PEM is encrypted', function () {
      const password = 's3cr3t';
      const encryptedPem = forge.pki.encryptRsaPrivateKey(rsaKeyPair.privateKey, password);
      assert.throws(() => pki.pemToDer(encryptedPem), /encrypted/);
    });
  });

  // -----------------------------------------------------------------
  // 2. pki.privateKeyFromPem
  // -----------------------------------------------------------------
  describe('#privateKeyFromPem()', function () {
    it('should parse a valid RSA PRIVATE KEY PEM and return an equivalent key object', function () {
      const pem = pki.privateKeyToPem(rsaKeyPair.privateKey);
      const parsedKey = pki.privateKeyFromPem(pem);
      // Compare the two keys (modulus and exponent are sufficient)
      assert.strictEqual(parsedKey.n.toString(16), rsaKeyPair.privateKey.n.toString(16));
      assert.strictEqual(parsedKey.e.toString(16), rsaKeyPair.privateKey.e.toString(16));
    });

    it('should throw for encrypted PEMs', function () {
      const password = 'pwd';
      const encryptedPem = forge.pki.encryptRsaPrivateKey(rsaKeyPair.privateKey, password);
      assert.throws(() => pki.privateKeyFromPem(encryptedPem), /encrypted/);
    });

    it('should throw with a custom error property when header type is unsupported', function () {
      // Create a PEM with an unrelated header type (e.g., CERTIFICATE)
      const fakePem = forge.pem.encode({
        type: 'CERTIFICATE',
        body: forge.util.encodeUtf8('dummy')
      });
      try {
        pki.privateKeyFromPem(fakePem);
        assert.fail('Expected an error to be thrown');
      } catch (err) {
        assert(err instanceof Error, 'Error instance expected');
        assert(/header type/.test(err.message), 'Message should mention header type');
        assert.strictEqual(err.headerType, 'CERTIFICATE', 'headerType property should be set');
      }
    });
  });

  // -----------------------------------------------------------------
  // 3. pki.privateKeyToPem
  // -----------------------------------------------------------------
  describe('#privateKeyToPem()', function () {
    it('should emit a PEM string that can be read back to the original key', function () {
      const pem = pki.privateKeyToPem(rsaKeyPair.privateKey);
      const parsedKey = pki.privateKeyFromPem(pem);
      assert.strictEqual(parsedKey.n.toString(16), rsaKeyPair.privateKey.n.toString(16));
      assert.strictEqual(parsedKey.e.toString(16), rsaKeyPair.privateKey.e.toString(16));
    });

    it('should respect the maxline argument (line length limit)', function () {
      const maxLine = 10; // very short line length to test wrapping
      const pem = pki.privateKeyToPem(rsaKeyPair.privateKey, maxLine);
      const lines = pem.split('\n').filter(l => l.length > 0 && !l.startsWith('-----'));
      // every line (except possibly the last) must be <= maxLine characters
      lines.forEach(line => {
        assert(line.length <= maxLine, `Line exceeds maxline (${line.length} > ${maxLine})`);
      });
    });

    it('should throw when called with an invalid key object', function () {
      assert.throws(() => pki.privateKeyToPem(undefined), /cannot read property/);
    });
  });

  // -----------------------------------------------------------------
  // 4. pki.privateKeyInfoToPem
  // -----------------------------------------------------------------
  describe('#privateKeyInfoToPem()', function () {
    it('should produce a PEM with type "PRIVATE KEY" from a valid ASN.1 PrivateKeyInfo object', function () {
      // Forge provides a helper to wrap an RSA key into PKCS#8 PrivateKeyInfo
      const privateKeyInfoAsn1 = forge.pki.privateKeyInfoToAsn1(rsaKeyPair.privateKey);
      const pem = pki.privateKeyInfoToPem(privateKeyInfoAsn1);
      // Verify PEM header/footer
      assert(pem.startsWith('-----BEGIN PRIVATE KEY-----'), 'PEM should start with PRIVATE KEY header');
      assert(pem.endsWith('-----END PRIVATE KEY-----\n'), 'PEM should end with PRIVATE KEY footer');
      // Decode the PEM back to ASN.1 and ensure it matches the original
      const decoded = forge.pem.decode(pem)[0];
      const reconstitutedAsn1 = forge.asn1.fromDer(decoded.body);
      assert.deepStrictEqual(reconstitutedAsn1, privateKeyInfoAsn1, 'ASN.1 structures should be identical');
    });

    it('should respect the maxline argument', function () {
      const privateKeyInfoAsn1 = forge.pki.privateKeyInfoToAsn1(rsaKeyPair.privateKey);
      const maxLine = 12;
      const pem = pki.privateKeyInfoToPem(privateKeyInfoAsn1, maxLine);
      const lines = pem.split('\n').filter(l => l.length > 0 && !l.startsWith('-----'));
      lines.forEach(line => {
        assert(line.length <= maxLine, `Line exceeds maxline (${line.length} > ${maxLine})`);
      });
    });

    it('should throw when a non‑ASN.1 object is supplied', function () {
      assert.throws(() => pki.privateKeyInfoToPem('not-an-asn1'), /expected ASN\.1/);
    });
  });
});
