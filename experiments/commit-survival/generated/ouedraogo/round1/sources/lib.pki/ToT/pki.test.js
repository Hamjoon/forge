/**
 * Mocha test suite for lib/pki.js (node‑forge)
 *
 * The tests cover:
 *   • pki.pemToDer
 *   • pki.privateKeyFromPem
 *   • pki.privateKeyToPem
 *   • pki.privateKeyInfoToPem
 *
 * All assertions use Node’s built‑in assert module.
 * No third‑party libraries besides node‑forge are imported.
 */

const assert = require('assert');
const forge = require('node-forge');
const pki = require('node-forge/lib/pki');
const asn1 = forge.asn1;

/**
 * Helper – generate a small RSA keypair (sync‑style using a Promise).
 * 512‑bit keys are sufficient for unit‑test speed while still exercising the
 * PKI code paths.
 */
function generateKeyPair (bits = 512) {
  return new Promise((resolve, reject) => {
    forge.pki.rsa.generateKeyPair({bits, e: 0x10001}, (err, kp) => {
      if (err) return reject(err);
      resolve(kp);
    });
  });
}

/**
 * Helper – split a PEM string into its base‑64 lines (ignores the header/footer).
 */
function pemBodyLines (pem) {
  return pem
    .trim()
    .split('\n')
    .filter(l => !l.startsWith('-----'));
}

/**
 * Helper – create a PKCS#8 PrivateKeyInfo ASN.1 structure from an RSA private key.
 * Node‑forge provides `forge.pki.privateKeyInfoToAsn1` but it is not exported
 * directly from lib/pki.js; however the function lives on the global `forge.pki`
 * object, so we can reach it via `forge.pki.privateKeyInfoToAsn1`.
 */
function createPrivateKeyInfoAsn1 (privateKey) {
  // `privateKeyInfoToAsn1` wraps the RSA key into a PKCS#8 structure.
  return forge.pki.privateKeyInfoToAsn1(privateKey);
}

/* ---------------------------------------------------------------------- */
/*                           Test Suite Begins                           */
/* ---------------------------------------------------------------------- */
describe('lib/pki.js – public key infrastructure helpers', function () {
  // A keypair that will be reused by all tests.
  let keypair;

  // Generate once before the whole suite runs.
  before(async function () {
    this.timeout(5000); // RSA generation can be a little slow on CI.
    keypair = await generateKeyPair();
  });

  /* ------------------------------------------------------------------ */
  /*                     pki.pemToDer – happy path                        */
  /* ------------------------------------------------------------------ */
  describe('#pemToDer()', function () {
    it('should convert a non‑encrypted PEM to DER correctly', function () {
      const rsaPem = pki.privateKeyToPem(keypair.privateKey);
      const derBuffer = pki.pemToDer(rsaPem); // returns a ByteStringBuffer

      // Expected DER bytes – same as converting the ASN.1 directly.
      const expectedDer = asn1.toDer(pki.privateKeyToAsn1(keypair.privateKey)).getBytes();

      assert.strictEqual(derBuffer.getBytes(), expectedDer);
    });

    it('should throw when given an encrypted PEM', function () {
      // Create an encrypted PEM using a password.
      const password = 's3cr3t';
      const encryptedPem = forge.pki.encryptRsaPrivateKey(
        keypair.privateKey,
        password,
        {algorithm: 'aes256'} // default is 3DES, using AES for variety.
      );

      assert.throws(() => {
        pki.pemToDer(encryptedPem);
      }, /encrypted/);
    });

    it('should throw for non‑string input', function () {
      assert.throws(() => {
        // @ts-ignore – intentionally passing a wrong type.
        pki.pemToDer(12345);
      }, /decode/);
    });
  });

  /* ------------------------------------------------------------------ */
  /*                pki.privateKeyFromPem – normal usage                  */
  /* ------------------------------------------------------------------ */
  describe('#privateKeyFromPem()', function () {
    it('should parse a PEM of type "RSA PRIVATE KEY"', function () {
      const rsaPem = pki.privateKeyToPem(keypair.privateKey);
      const parsedKey = pki.privateKeyFromPem(rsaPem);

      // Compare the essential RSA parameters.
      assert.strictEqual(parsedKey.n.toString(16), keypair.privateKey.n.toString(16));
      assert.strictEqual(parsedKey.e.toString(16), keypair.privateKey.e.toString(16));
      assert.strictEqual(parsedKey.d.toString(16), keypair.privateKey.d.toString(16));
    });

    it('should parse a PEM of type "PRIVATE KEY" (PKCS#8)', function () {
      // Build a PKCS#8 PrivateKeyInfo ASN.1 object and encode it.
      const pkcs8Asn1 = createPrivateKeyInfoAsn1(keypair.privateKey);
      const pkcs8Pem = pki.privateKeyInfoToPem(pkcs8Asn1);

      const parsedKey = pki.privateKeyFromPem(pkcs8Pem);

      assert.strictEqual(parsedKey.n.toString(16), keypair.privateKey.n.toString(16));
      assert.strictEqual(parsedKey.e.toString(16), keypair.privateKey.e.toString(16));
      assert.strictEqual(parsedKey.d.toString(16), keypair.privateKey.d.toString(16));
    });

    it('should reject a PEM with an unexpected header type', function () {
      const pubPem = forge.pki.publicKeyToPem(keypair.publicKey);
      let err;
      try {
        pki.privateKeyFromPem(pubPem);
      } catch (e) {
        err = e;
      }
      assert(err instanceof Error, 'expected an error to be thrown');
      assert.strictEqual(err.headerType, 'PUBLIC KEY');
    });

    it('should reject an encrypted private key PEM', function () {
      const pwd = 'top‑secret';
      const encPem = forge.pki.encryptRsaPrivateKey(keypair.privateKey, pwd);
      assert.throws(() => {
        pki.privateKeyFromPem(encPem);
      }, /encrypted/);
    });
  });

  /* ------------------------------------------------------------------ */
  /*               pki.privateKeyToPem – line‑length handling             */
  /* ------------------------------------------------------------------ */
  describe('#privateKeyToPem()', function () {
    it('should encode an RSA private key to a PEM string (default line length)', function () {
      const pem = pki.privateKeyToPem(keypair.privateKey);
      const decoded = forge.pem.decode(pem)[0];

      assert.strictEqual(decoded.type, 'RSA PRIVATE KEY');

      // Verify that the body matches the DER we would obtain directly.
      const expectedDer = asn1.toDer(pki.privateKeyToAsn1(keypair.privateKey)).getBytes();
      assert.strictEqual(decoded.body, expectedDer);
    });

    it('should respect the maxline option (e.g., 40 chars per line)', function () {
      const maxLine = 40;
      const pem = pki.privateKeyToPem(keypair.privateKey, maxLine);
      const lines = pemBodyLines(pem);

      // All data lines (excluding the last which may be shorter) must be ≤ maxLine.
      lines.forEach(line => {
        assert(line.length <= maxLine, `Line length ${line.length} exceeds ${maxLine}`);
      });
    });
  });

  /* ------------------------------------------------------------------ */
  /*                pki.privateKeyInfoToPem – PKCS#8 output              */
  /* ------------------------------------------------------------------ */
  describe('#privateKeyInfoToPem()', function () {
    it('should encode a PrivateKeyInfo ASN.1 object to a PEM of type "PRIVATE KEY"', function () {
      const pkcs8Asn1 = createPrivateKeyInfoAsn1(keypair.privateKey);
      const pem = pki.privateKeyInfoToPem(pkcs8Asn1);
      const decoded = forge.pem.decode(pem)[0];

      assert.strictEqual(decoded.type, 'PRIVATE KEY');

      // Body should equal the DER encoding of the supplied ASN.1 object.
      const expectedDer = asn1.toDer(pkcs8Asn1).getBytes();
      assert.strictEqual(decoded.body, expectedDer);
    });

    it('should honour the maxline option', function () {
      const pkcs8Asn1 = createPrivateKeyInfoAsn1(keypair.privateKey);
      const maxLine = 50;
      const pem = pki.privateKeyInfoToPem(pkcs8Asn1, maxLine);
      const lines = pemBodyLines(pem);
      lines.forEach(line => {
        assert(line.length <= maxLine, `Line length ${line.length} exceeds ${maxLine}`);
      });
    });

    it('should throw if a non‑ASN.1 object is supplied', function () {
      assert.throws(() => {
        // @ts-ignore – intentionally invalid argument.
        pki.privateKeyInfoToPem('not an asn1 object');
      }, /toDer/);
    });
  });
});
