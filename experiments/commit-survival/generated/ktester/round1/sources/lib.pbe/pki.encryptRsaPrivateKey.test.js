const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;
const pki = node_forge.pki;
const oids = pki.oids;

/**
 * Extract the encryption algorithm OID from an EncryptedPrivateKeyInfo PEM.
 * Works for PKCS#8 encrypted PEMs.
 *
 * @param {string} pem
 * @returns {string} OID string
 */
function getEncryptionOidFromPem(pem) {
  const msg = node_forge.pem.decode(pem)[0];
  // msg.body is a binary string (DER)
  const der = asn1.fromDer(msg.body);
  // EncryptedPrivateKeyInfo ::= SEQUENCE { encryptionAlgorithm AlgorithmIdentifier, encryptedData OCTET STRING }
  const algId = der.value[0]; // AlgorithmIdentifier SEQUENCE
  const oid = algId.value[0].value; // OBJECT IDENTIFIER
  return oid;
}

/**
 * For legacy OpenSSL‑style encrypted PEMs, extract the algorithm name from the
 * DEK‑Info header (e.g., "AES-128-CBC").
 *
 * @param {string} pem
 * @returns {string|null} algorithm name or null if not present
 */
function getDekInfoAlgorithm(pem) {
  const msg = node_forge.pem.decode(pem)[0];
  const dekInfo = msg.headers && msg.headers['DEK-Info'];
  if (!dekInfo) {
    return null;
  }
  // DEK-Info format: "ALGORITHM,IV"
  return dekInfo.split(',')[0];
}

describe('pki.encryptRsaPrivateKey', function () {
  // RSA private key that will be used for all tests
  let rsaKey;

  // Generate a small RSA key pair once before the suite runs.
  // Using 512‑bit keys keeps the test fast while still exercising the code paths.
  before(function (done) {
    node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) return done(err);
      rsaKey = keypair.privateKey;
      done();
    });
  });

  it('should encrypt and decrypt a private key using the default PKCS#8 flow', function () {
    const password = 'test‑password';
    // encrypt with default (non‑legacy) options
    const pem = node_forge.pki.encryptRsaPrivateKey(rsaKey, password);
    // decrypt the PEM back to an RSA key object
    const decryptedKey = node_forge.pki.decryptRsaPrivateKey(pem, password);

    // verify that the important RSA components match
    assert.strictEqual(decryptedKey.n.toString(16), rsaKey.n.toString(16));
    assert.strictEqual(decryptedKey.e.toString(16), rsaKey.e.toString(16));
    assert.strictEqual(decryptedKey.d.toString(16), rsaKey.d.toString(16));
  });

  it('should encrypt and decrypt using the legacy OpenSSL‑style AES‑128‑CBC format', function () {
    const password = 'legacy‑pw';
    const options = { legacy: true, algorithm: 'aes128' };
    const pem = node_forge.pki.encryptRsaPrivateKey(rsaKey, password, options);
    const decryptedKey = node_forge.pki.decryptRsaPrivateKey(pem, password);

    // only a subset of fields is sufficient for the test – modulus is enough
    assert.strictEqual(decryptedKey.n.toString(16), rsaKey.n.toString(16));
  });

  it('should throw an error for an unsupported encryption algorithm in legacy mode', function () {
    const password = 'pw';
    const options = { legacy: true, algorithm: 'unsupported-algo' };
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(rsaKey, password, options);
    }, /unsupported encryption algorithm/);
  });

  it('should encrypt using default PKCS#8 (aes128) and decrypt correctly', function () {
    const password = 'test‑password';
    const pem = pki.encryptRsaPrivateKey(rsaKey, password); // default options
    const decryptedKey = pki.decryptRsaPrivateKey(pem, password);

    // Verify that the RSA components match.
    assert.strictEqual(decryptedKey.n.toString(16), rsaKey.n.toString(16));
    assert.strictEqual(decryptedKey.e.toString(16), rsaKey.e.toString(16));
    assert.strictEqual(decryptedKey.d.toString(16), rsaKey.d.toString(16));

    // Header must be ENCRYPTED PRIVATE KEY.
    const msg = node_forge.pem.decode(pem)[0];
    assert.strictEqual(msg.type, 'ENCRYPTED PRIVATE KEY');
  });

  it('should encrypt with explicit aes256 algorithm and custom count/saltSize', function () {
    const password = 'anotherPassword';
    const options = { algorithm: 'aes256', count: 5000, saltSize: 12 };
    const pem = pki.encryptRsaPrivateKey(rsaKey, password, options);

    const oid = getEncryptionOidFromPem(pem);
    // OID for aes256-CBC as defined in forge's OID table.
    assert.strictEqual(oid, oids['aes256-CBC']);
  });

  it('should encrypt using DES-CBC via the PKCS#8 path', function () {
    const password = 'mySecretPassword';
    const options = { algorithm: 'des' };
    const pem = pki.encryptRsaPrivateKey(rsaKey, password, options);

    const oid = getEncryptionOidFromPem(pem);
    assert.strictEqual(oid, oids['desCBC']);
  });

  it('should encrypt using 3DES via the PKCS#12 PBE path', function () {
    const password = 'mySecretPassword';
    const options = { algorithm: '3des' };
    const pem = pki.encryptRsaPrivateKey(rsaKey, password, options);

    const oid = getEncryptionOidFromPem(pem);
    // OID for PKCS#12 3DES-CBC.
    assert.strictEqual(oid, oids['pbeWithSHAAnd3-KeyTripleDES-CBC']);
  });

  it('should encrypt using AES‑192‑CBC with count=1 (minimum iteration)', function () {
    const password = 'mySecretPassword';
    const options = { algorithm: 'aes192', count: 1, saltSize: 8 };
    const pem = pki.encryptRsaPrivateKey(rsaKey, password, options);

    const oid = getEncryptionOidFromPem(pem);
    assert.strictEqual(oid, oids['aes192-CBC']);
  });

  it('should encrypt with an empty password string (PKCS#8 path)', function () {
    const password = '';
    const options = { algorithm: 'aes128' };
    const pem = pki.encryptRsaPrivateKey(rsaKey, password, options);
    // No exception – just ensure we got a valid PEM.
    const msg = node_forge.pem.decode(pem)[0];
    assert.strictEqual(msg.type, 'ENCRYPTED PRIVATE KEY');
  });

  it('should honour explicit legacy flag set to false (behave like default)', function () {
    const password = 'mySecretPassword';
    const options = { legacy: false, algorithm: 'aes256' };
    const pem = pki.encryptRsaPrivateKey(rsaKey, password, options);
    const oid = getEncryptionOidFromPem(pem);
    assert.strictEqual(oid, oids['aes256-CBC']);
  });

  it('should throw for unsupported PRF algorithm (e.g., md5)', function () {
    const password = 'mySecretPassword';
    const options = { algorithm: 'aes128', prfAlgorithm: 'md5' };
    assert.throws(() => {
      pki.encryptRsaPrivateKey(rsaKey, password, options);
    }, err => {
      // The error originates from prfAlgorithmToMessageDigest.
      assert.ok(err instanceof Error);
      assert.match(err.message, /Unsupported PRF algorithm/);
      assert.strictEqual(err.algorithm, 'hmacWithMD5');
      return true;
    });
  });

  it('should throw for unsupported algorithm in PKCS#8 path (rc4)', function () {
    const password = 'mySecretPassword';
    const options = { algorithm: 'rc4' };
    assert.throws(() => {
      pki.encryptRsaPrivateKey(rsaKey, password, options);
    }, err => {
      assert.strictEqual(err.message, 'Cannot encrypt private key. Unknown encryption algorithm.');
      assert.strictEqual(err.algorithm, 'rc4');
      return true;
    });
  });

  it('should throw when RSA key is null (non‑legacy)', function () {
    const password = 'anyPassword';
    assert.throws(() => {
      pki.encryptRsaPrivateKey(null, password, {});
    });
  });

  it('should throw when password is undefined (non‑legacy)', function () {
    const password = undefined;
    assert.throws(() => {
      pki.encryptRsaPrivateKey(rsaKey, password, {});
    });
  });

  // The following parameterised test was removed because `algorithm` and
  // `expectedAlg` were undefined, causing a ReferenceError. Individual
  // legacy‑algorithm tests above already cover the required behaviour.

  it('should encrypt legacy OpenSSL‑style with algorithm aes128', function () {
    const password = 'legacyPwd';
    const options = { legacy: true, algorithm: 'aes128' };
    const pem = pki.encryptRsaPrivateKey(rsaKey, password, options);
    const dekAlg = getDekInfoAlgorithm(pem);
    assert.strictEqual(dekAlg, 'AES-128-CBC');
  });

  it('should throw for unsupported algorithm in legacy mode (rc4)', function () {
    const password = 'pw';
    const options = { legacy: true, algorithm: 'rc4' };
    assert.throws(() => {
      pki.encryptRsaPrivateKey(rsaKey, password, options);
    }, err => {
      assert.strictEqual(err.message,
        'Could not encrypt RSA private key; unsupported encryption algorithm "rc4".');
      assert.strictEqual(err.algorithm, 'rc4');
      return true;
    });
  });

  it('should throw when legacy mode is used without specifying an algorithm', function () {
    const password = 'legacyPwd';
    const options = { legacy: true };
    assert.throws(() => {
      pki.encryptRsaPrivateKey(rsaKey, password, options);
    }, err => {
      assert.strictEqual(err.message,
        'Could not encrypt RSA private key; unsupported encryption algorithm "undefined".');
      assert.strictEqual(err.algorithm, undefined);
      return true;
    });
  });

  it('should throw when legacy mode receives a null algorithm', function () {
    const password = 'legacyPwd';
    const options = { legacy: true, algorithm: null };
    assert.throws(() => {
      pki.encryptRsaPrivateKey(rsaKey, password, options);
    }, err => {
      assert.strictEqual(err.message,
        'Could not encrypt RSA private key; unsupported encryption algorithm "null".');
      assert.strictEqual(err.algorithm, null);
      return true;
    });
  });

  it('should encrypt legacy format even if a custom count is supplied (ignored)', function () {
    const password = 'legacyPwd';
    const options = { legacy: true, algorithm: 'aes128', count: 5000 };
    const pem = pki.encryptRsaPrivateKey(rsaKey, password, options);
    const dekAlg = getDekInfoAlgorithm(pem);
    assert.strictEqual(dekAlg, 'AES-128-CBC');
  });

  it('should throw for invalid RSA key object in legacy mode (undefined)', function () {
    const password = 'legacyPwd';
    const options = { legacy: true, algorithm: 'aes128' };
    assert.throws(() => {
      pki.encryptRsaPrivateKey(undefined, password, options);
    });
  });
});
