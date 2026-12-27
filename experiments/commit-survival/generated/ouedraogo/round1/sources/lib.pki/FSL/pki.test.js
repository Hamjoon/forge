const assert = require('assert');
const forge = require('node-forge');
const pki = require('node-forge/lib/pki');

/**
 * Helper: generate a small RSA key pair (fast for test environment)
 */
function generateKeyPair() {
  // 512‑bit keys are sufficient for unit‑test purposes and run quickly.
  return forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
}

/**
 * Helper: strip line‑breaks from a PEM header/footer block for easier comparison.
 */
function stripPemHeader(pem, header) {
  const re = new RegExp(`-----BEGIN ${header}-----\\s*([\\s\\S]*?)\\s*-----END ${header}-----`);
  const m = pem.match(re);
  return m ? m[1].replace(/\s+/g, '') : null;
}

describe('pki module', function () {
  let keyPair; // {publicKey, privateKey}

  beforeEach(function () {
    keyPair = generateKeyPair();
  });

  /** -------------------------------------------------
   *  pki.pemToDer
   *  ------------------------------------------------- */
  describe('pemToDer()', function () {
    it('converts an unencrypted RSA PRIVATE KEY PEM to DER', function () {
      const rsaPem = pki.privateKeyToPem(keyPair.privateKey);
      const der = pki.pemToDer(rsaPem);
      // The body of the PEM is the DER bytes – compare lengths & content.
      const msg = forge.pem.decode(rsaPem)[0];
      const expected = forge.util.createBuffer(msg.body);
      assert.strictEqual(der.length(), expected.length());
      assert.strictEqual(der.bytes(), expected.bytes());
    });

    it('throws when the PEM is encrypted', function () {
      // forge.pki.encryptRsaPrivateKey creates an encrypted PKCS#1 PEM.
      const password = 's3cr3t';
      const encryptedPem = forge.pki.encryptRsaPrivateKey(keyPair.privateKey, password);
      assert.throws(() => pki.pemToDer(encryptedPem), /encrypted/);
    });
  });

  /** -------------------------------------------------
   *  pki.privateKeyFromPem
   *  ------------------------------------------------- */
  describe('privateKeyFromPem()', function () {
    it('parses a RSA PRIVATE KEY PEM (PKCS#1)', function () {
      const rsaPem = pki.privateKeyToPem(keyPair.privateKey);
      const key = pki.privateKeyFromPem(rsaPem);
      // Compare the essential RSA parameters.
      assert.strictEqual(key.n.toString(16), keyPair.privateKey.n.toString(16));
      assert.strictEqual(key.e.toString(16), keyPair.privateKey.e.toString(16));
      assert.strictEqual(key.d.toString(16), keyPair.privateKey.d.toString(16));
    });

    it('parses a PRIVATE KEY PEM (PKCS#8)', function () {
      // Convert the RSA key to PKCS#8 (PrivateKeyInfo) first.
      const pkcs8Asn1 = forge.pki.privateKeyInfoToAsn1(keyPair.privateKey);
      const pkcs8Pem = pki.privateKeyInfoToPem(pkcs8Asn1);
      const key = pki.privateKeyFromPem(pkcs8Pem);
      assert.strictEqual(key.n.toString(16), keyPair.privateKey.n.toString(16));
    });

    it('throws with a helpful headerType when PEM header is not a private key', function () {
      const publicPem = forge.pki.publicKeyToPem(keyPair.publicKey);
      const err = assert.throws(() => pki.privateKeyFromPem(publicPem), /header type/);
      // The error object should expose the offending header type.
      assert.strictEqual(err.headerType, 'PUBLIC KEY');
    });

    it('throws when the PEM is encrypted', function () {
      const password = 'passwd';
      const encryptedPem = forge.pki.encryptRsaPrivateKey(keyPair.privateKey, password);
      assert.throws(() => pki.privateKeyFromPem(encryptedPem), /encrypted/);
    });
  });

  /** -------------------------------------------------
   *  pki.privateKeyToPem
   *  ------------------------------------------------- */
  describe('privateKeyToPem()', function () {
    it('produces a PEM that round‑trips via privateKeyFromPem()', function () {
      const pem = pki.privateKeyToPem(keyPair.privateKey);
      // Header must be RSA PRIVATE KEY
      assert.ok(pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'));
      const parsed = pki.privateKeyFromPem(pem);
      assert.strictEqual(parsed.n.toString(16), keyPair.privateKey.n.toString(16));
    });

    it('honors the maxline option (line length)', function () {
      const maxline = 40;
      const pem = pki.privateKeyToPem(keyPair.privateKey, maxline);
      // Split the PEM body into lines and verify each line length (except the last).
      const body = stripPemHeader(pem, 'RSA PRIVATE KEY');
      const lines = body.match(new RegExp(`.{1,${maxline}}`, 'g'));
      // All lines except possibly the last should be exactly `maxline` characters.
      for (let i = 0; i < lines.length - 1; i++) {
        assert.strictEqual(lines[i].length, maxline);
      }
    });
  });

  /** -------------------------------------------------
   *  pki.privateKeyInfoToPem
   *  ------------------------------------------------- */
  describe('privateKeyInfoToPem()', function () {
    it('produces a PKCS#8 PEM that can be read back', function () {
      // Build a PrivateKeyInfo ASN.1 structure from the RSA key.
      const pkcs8Asn1 = forge.pki.privateKeyInfoToAsn1(keyPair.privateKey);
      const pem = pki.privateKeyInfoToPem(pkcs8Asn1);
      // Header must be PRIVATE KEY (PKCS#8)
      assert.ok(pem.startsWith('-----BEGIN PRIVATE KEY-----'));

      // The PEM should be parsable by privateKeyFromPem().
      const parsed = pki.privateKeyFromPem(pem);
      assert.strictEqual(parsed.n.toString(16), keyPair.privateKey.n.toString(16));
    });

    it('honors the maxline option', function () {
      const pkcs8Asn1 = forge.pki.privateKeyInfoToAsn1(keyPair.privateKey);
      const maxline = 30;
      const pem = pki.privateKeyInfoToPem(pkcs8Asn1, maxline);
      const body = stripPemHeader(pem, 'PRIVATE KEY');
      const lines = body.match(new RegExp(`.{1,${maxline}}`, 'g'));
      for (let i = 0; i < lines.length - 1; i++) {
        assert.strictEqual(lines[i].length, maxline);
      }
    });
  });
});
