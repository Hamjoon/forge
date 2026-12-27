/**
 * pki.test.js
 *
 * Comprehensive tests for the public‑key‑infrastructure (PKI) helpers in
 * `node-forge/lib/pki`.
 *
 * The tests cover:
 *   - pki.pemToDer (normal and encrypted PEM handling)
 *   - pki.privateKeyFromPem (valid, wrong header, encrypted)
 *   - pki.privateKeyToPem (round‑trip, maxline handling)
 *   - pki.privateKeyInfoToPem (round‑trip, maxline handling)
 *
 * Run with Mocha:
 *   $ npx mocha pki.test.js
 */

const assert = require('assert');
const forge = require('node-forge');               // whole forge library
const pki = require('node-forge/lib/pki');          // module under test
const asn1 = forge.asn1;                           // shortcut used by the module

/**
 * Helper: generate a small RSA key pair synchronously.
 * 512‑bit keys are fast enough for unit tests and sufficient for structural checks.
 */
function generateKeyPair() {
  // generateKeyPair is synchronous when a callback isn’t supplied.
  return forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
}

/**
 * Helper: strip the line‑breaks from a PEM string for easier length checks.
 */
function stripPemLines(pem) {
  return pem.replace(/-----(BEGIN|END) [^-]+-----/g, '').replace(/\r?\n/g, '');
}

/**
 * Helper: decode a PEM string using forge.pem and return the first message object.
 */
function decodeFirstPem(pem) {
  const msgs = forge.pem.decode(pem);
  assert.ok(Array.isArray(msgs) && msgs.length > 0, 'PEM should decode to at least one message');
  return msgs[0];
}

/* -------------------------------------------------------------------------- */
/*  Test Suite                                                               */
/* -------------------------------------------------------------------------- */
describe('node-forge/lib/pki', function () {
  let keypair;          // generated RSA key pair
  let privatePem;       // PEM string of the private key (unencrypted)
  let encryptedPem;     // PEM string of the same private key, encrypted with a password
  const password = 'test‑password';

  before(function () {
    // generate keys once for the whole suite
    keypair = generateKeyPair();
    privatePem = forge.pki.privateKeyToPem(keypair.privateKey);

    // encrypt the private key to obtain an ENCRYPTED PEM (used for error paths)
    encryptedPem = forge.pki.encryptRsaPrivateKey(
      keypair.privateKey,
      password,
      {
        algorithm: 'aes256',
        count: 5,
        saltSize: 8
      }
    );
  });

  /* ---------------------------------------------------------------------- */
  /*  pki.pemToDer                                                          */
  /* ---------------------------------------------------------------------- */
  describe('#pemToDer', function () {
    it('should convert a normal PEM (RSA PRIVATE KEY) to DER correctly', function () {
      const derBuffer = pki.pemToDer(privatePem);
      // Verify that the DER we get matches the DER produced by forge directly
      const expectedDer = forge.util.createBuffer(
        decodeFirstPem(privatePem).body
      );
      assert.strictEqual(derBuffer.bytes(), expectedDer.bytes(),
        'DER output should match the body of the decoded PEM');
    });

    it('should throw when the PEM is encrypted', function () {
      assert.throws(
        () => pki.pemToDer(encryptedPem),
        err => err instanceof Error &&
               err.message.includes('PEM is encrypted')
      );
    });
  });

  /* ---------------------------------------------------------------------- */
  /*  pki.privateKeyFromPem                                                  */
  /* ---------------------------------------------------------------------- */
  describe('#privateKeyFromPem', function () {
    it('should parse a valid RSA PRIVATE KEY PEM and return a matching key', function () {
      const parsedKey = pki.privateKeyFromPem(privatePem);
      // Compare the modulus and exponent – they uniquely identify the key
      assert.strictEqual(parsedKey.n.toString(16), keypair.privateKey.n.toString(16),
        'Modulus should be identical');
      assert.strictEqual(parsedKey.e.toString(16), keypair.privateKey.e.toString(16),
        'Public exponent should be identical');
    });

    it('should throw with a custom headerType when PEM header is not a private key', function () {
      const publicPem = forge.pki.publicKeyToPem(keypair.publicKey);
      const err = assert.throws(
        () => pki.privateKeyFromPem(publicPem),
        err => err instanceof Error && err.headerType === 'PUBLIC KEY'
      );
      assert.strictEqual(err.headerType, 'PUBLIC KEY',
        'Error should expose the offending header type');
    });

    it('should throw when the PEM is encrypted', function () {
      assert.throws(
        () => pki.privateKeyFromPem(encryptedPem),
        err => err instanceof Error &&
               err.message.includes('PEM is encrypted')
      );
    });
  });

  /* ---------------------------------------------------------------------- */
  /*  pki.privateKeyToPem                                                    */
  /* ---------------------------------------------------------------------- */
  describe('#privateKeyToPem', function () {
    it('should round‑trip a private key via PEM encoding/decoding', function () {
      const pem = pki.privateKeyToPem(keypair.privateKey);
      const roundTripKey = pki.privateKeyFromPem(pem);
      assert.strictEqual(roundTripKey.n.toString(16), keypair.privateKey.n.toString(16));
      assert.strictEqual(roundTripKey.e.toString(16), keypair.privateKey.e.toString(16));
    });

    it('should respect the maxline option (line length ≤ maxline)', function () {
      const maxline = 30; // deliberately small to force wrapping
      const pem = pki.privateKeyToPem(keypair.privateKey, maxline);
      const body = stripPemLines(pem);
      // The body part is base64 – each line (except possibly the last) must be ≤ maxline
      const lines = pem.split(/\r?\n/).filter(l => !/^----/.test(l) && l.trim().length > 0);
      lines.forEach(line => {
        assert.ok(line.length <= maxline,
          `PEM line length ${line.length} exceeds maxline ${maxline}`);
      });
    });
  });

  /* ---------------------------------------------------------------------- */
  /*  pki.privateKeyInfoToPem                                                */
  /* ---------------------------------------------------------------------- */
  describe('#privateKeyInfoToPem', function () {
    let privateKeyInfo; // ASN.1 PrivateKeyInfo object

    before(function () {
      // Convert the RSA private key to a PrivateKeyInfo ASN.1 structure
      privateKeyInfo = pki.privateKeyToAsn1(keypair.privateKey);
    });

    it('should produce a PEM with type "PRIVATE KEY" that matches the original ASN.1 DER', function () {
      const pem = pki.privateKeyInfoToPem(privateKeyInfo);
      const msg = decodeFirstPem(pem);
      assert.strictEqual(msg.type, 'PRIVATE KEY');

      // DER generated directly from the ASN.1 object
      const expectedDer = asn1.toDer(privateKeyInfo).getBytes();
      assert.strictEqual(msg.body, expectedDer,
        'PEM body should be the DER encoding of the supplied PrivateKeyInfo');
    });

    it('should respect the maxline option when encoding PrivateKeyInfo', function () {
      const maxline = 40;
      const pem = pki.privateKeyInfoToPem(privateKeyInfo, maxline);
      const lines = pem.split(/\r?\n/).filter(l => !/^----/.test(l) && l.trim().length > 0);
      lines.forEach(line => {
        assert.ok(line.length <= maxline,
          `Line length ${line.length} exceeds maxline ${maxline}`);
      });
    });
  });
});
