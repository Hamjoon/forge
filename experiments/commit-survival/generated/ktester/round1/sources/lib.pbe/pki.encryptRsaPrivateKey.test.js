const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper: extract the encryption algorithm OID from a PKCS#8 encrypted PEM.
 * Parses the ASN.1 structure manually and converts the DER‑encoded OID
 * to its dotted string representation.
 */
function getEncryptionOidFromPem(pem) {
  // Strip PEM headers/footers and whitespace
  const b64 = pem
    .replace(/-----BEGIN ENCRYPTED PRIVATE KEY-----/, '')
    .replace(/-----END ENCRYPTED PRIVATE KEY-----/, '')
    .replace(/\s+/g, '');
  // Decode base64 to a binary string
  const der = node_forge.util.decode64(b64);
  // Parse DER to ASN.1
  const asn1 = node_forge.asn1.fromDer(der);
  // EncryptedPrivateKeyInfo ::= SEQUENCE {
  //   encryptionAlgorithm AlgorithmIdentifier,
  //   encryptedData OCTET STRING
  // }
  const algId = asn1.value[0]; // AlgorithmIdentifier
  const oidNode = algId.value[0]; // OBJECT IDENTIFIER (DER‑encoded)

  // Convert DER‑encoded OID bytes to dotted string form
  const oidDer = node_forge.util.createBuffer(oidNode.value);
  const oid = node_forge.asn1.derToOid(oidDer);
  return oid;
}

/**
 * Helper: parse the DEK-Info line from a legacy PEM (OpenSSL‑style).
 * Returns an object { algorithm, ivHex }.
 */
function getDekInfo(pem) {
  const dekLine = pem
    .split('\n')
    .find(line => line.trim().toUpperCase().startsWith('DEK-INFO:'));
  if (!dekLine) {
    return {};
  }
  const match = dekLine.match(/DEK-Info:\s*([A-Z0-9-]+),([A-F0-9]+)/i);
  if (!match) {
    return {};
  }
  return { algorithm: match[1], ivHex: match[2] };
}

describe('pki.encryptRsaPrivateKey', function () {
  // RSA key pair that will be used for all tests
  let rsaKeyPair = null;
  const password = 'test-password';

  // -------------------------------------------------------------------------
  // Global setup – generate a small RSA key pair once for the suite.
  // -------------------------------------------------------------------------
  before(async function () {
    // generateKeyPair is asynchronous; wrap it in a Promise for Mocha.
    rsaKeyPair = await new Promise((resolve, reject) => {
      node_forge.pki.rsa.generateKeyPair(
        { bits: 512, e: 0x10001 },
        (err, keypair) => (err ? reject(err) : resolve(keypair))
      );
    });
  });

  // -------------------------------------------------------------------------
  // No per‑test state is required, but the hooks are kept for completeness.
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // nothing to initialise per test
  });

  afterEach(function () {
    // nothing to clean up per test
  });

  after(function () {
    // release the generated key pair
    rsaKeyPair = null;
  });

  // -------------------------------------------------------------------------
  // 1. Standard PKCS#8 encryption (default, non‑legacy)
  // -------------------------------------------------------------------------
  it('should encrypt an RSA private key using PKCS#8 and return PEM', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      rsaKeyPair.privateKey,
      password,
      {} // default options
    );

    // PEM should start with the correct header/footer
    assert.ok(
      pem.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----'),
      'PEM does not start with ENCRYPTED PRIVATE KEY header'
    );
    // Be tolerant about trailing newlines
    assert.ok(
      pem.trim().endsWith('-----END ENCRYPTED PRIVATE KEY-----'),
      'PEM does not end with ENCRYPTED PRIVATE KEY footer'
    );

    // Decrypt and verify that the original key material is recovered
    const decryptedKey = node_forge.pki.decryptRsaPrivateKey(pem, password);
    assert.ok(decryptedKey, 'Decryption returned null');

    // Compare a few critical components (modulus and private exponent)
    assert.ok(
      decryptedKey.n.equals(rsaKeyPair.privateKey.n),
      'Modulus (n) does not match after decryption'
    );
    assert.ok(
      decryptedKey.d.equals(rsaKeyPair.privateKey.d),
      'Private exponent (d) does not match after decryption'
    );
  });

  // -------------------------------------------------------------------------
  // 2. Legacy OpenSSL‑style encryption (AES‑128‑CBC)
  // -------------------------------------------------------------------------
  it('should encrypt using legacy mode with AES‑128‑CBC and be decryptable', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      rsaKeyPair.privateKey,
      password,
      { algorithm: 'aes128', legacy: true }
    );

    // Legacy PEM header is "RSA PRIVATE KEY"
    assert.ok(
      pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'),
      'Legacy PEM does not start with RSA PRIVATE KEY header'
    );

    // The DEK‑Info line must contain the algorithm name
    const dekInfoMatch = pem.match(/DEK-Info:\s*([A-Z0-9-]+),/);
    assert.ok(dekInfoMatch, 'DEK-Info line missing');
    assert.strictEqual(
      dekInfoMatch[1],
      'AES-128-CBC',
      'DEK-Info algorithm does not match requested legacy algorithm'
    );

    // Decrypt the legacy PEM and compare key material
    const decryptedKey = node_forge.pki.decryptRsaPrivateKey(pem, password);
    assert.ok(decryptedKey, 'Decryption of legacy PEM returned null');

    assert.ok(
      decryptedKey.n.equals(rsaKeyPair.privateKey.n),
      'Modulus (n) does not match after legacy decryption'
    );
    assert.ok(
      decryptedKey.d.equals(rsaKeyPair.privateKey.d),
      'Private exponent (d) does not match after legacy decryption'
    );
  });

  // -------------------------------------------------------------------------
  // 3. Unsupported algorithm should throw a clear error
  // -------------------------------------------------------------------------
  it('should throw an error for an unsupported encryption algorithm', function () {
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        rsaKeyPair.privateKey,
        password,
        { algorithm: 'unsupported-algo', legacy: true }
      );
    }, err => {
      // The library reports the algorithm as unsupported
      return err instanceof Error && /unsupported encryption algorithm/.test(err.message);
    });
  });

  // -------------------------------------------------------------------------
  // Additional tests (some duplicate of earlier checks, kept for completeness)
  // -------------------------------------------------------------------------
  it('should encrypt with default options (PKCS#8) and be decryptable', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      rsaKeyPair.privateKey,
      password,
      {} // default options
    );

    // PEM header/footer (tolerate trailing newline)
    assert.ok(
      pem.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----'),
      'Missing ENCRYPTED PRIVATE KEY header'
    );
    assert.ok(
      pem.trim().endsWith('-----END ENCRYPTED PRIVATE KEY-----'),
      'Missing ENCRYPTED PRIVATE KEY footer'
    );

    // Decrypt and compare key material
    const decrypted = node_forge.pki.decryptRsaPrivateKey(pem, password);
    assert.ok(decrypted, 'Decryption returned null');
    assert.ok(decrypted.n.equals(rsaKeyPair.privateKey.n), 'Modulus mismatch');
    assert.ok(decrypted.d.equals(rsaKeyPair.privateKey.d), 'Private exponent mismatch');
  });

  it('should honour the explicit algorithm option (aes256) and set correct OID', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      rsaKeyPair.privateKey,
      password,
      { algorithm: 'aes256' }
    );

    const oid = getEncryptionOidFromPem(pem);
    const expectedOid = node_forge.pki.oids['aes256-CBC']; // 2.16.840.1.101.3.4.1.42
    assert.strictEqual(oid, expectedOid, 'Encryption OID does not match aes256-CBC');
  });

  it('should encrypt using DES algorithm and expose the correct OID', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      rsaKeyPair.privateKey,
      password,
      { algorithm: 'des' }
    );

    const oid = getEncryptionOidFromPem(pem);
    const expectedOid = node_forge.pki.oids['desCBC']; // 1.3.14.3.2.7
    assert.strictEqual(oid, expectedOid, 'Encryption OID does not match desCBC');
  });

  it('should accept custom count (1) and empty salt (size 0) without throwing', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      rsaKeyPair.privateKey,
      password,
      { algorithm: 'aes128', count: 1, saltSize: 0 }
    );

    assert.ok(pem.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----'), 'PEM header missing');
  });

  it('should accept an empty string password and still produce a PEM', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      rsaKeyPair.privateKey,
      '',
      {}
    );

    assert.ok(pem.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----'), 'PEM header missing');
  });

  it('should round‑trip (encrypt → decrypt) with aes256', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      rsaKeyPair.privateKey,
      password,
      { algorithm: 'aes256' }
    );

    const decrypted = node_forge.pki.decryptRsaPrivateKey(pem, password);
    assert.ok(decrypted, 'Decryption returned null');
    assert.ok(decrypted.n.equals(rsaKeyPair.privateKey.n), 'Modulus mismatch after round‑trip');
    assert.ok(decrypted.e.equals(rsaKeyPair.privateKey.e), 'Public exponent mismatch after round‑trip');
    assert.ok(decrypted.d.equals(rsaKeyPair.privateKey.d), 'Private exponent mismatch after round‑trip');
  });

  it('should propagate errors for unsupported algorithm (rc4) in standard mode', function () {
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        rsaKeyPair.privateKey,
        password,
        { algorithm: 'rc4' }
      );
    }, err => err instanceof Error && /unsupported encryption algorithm/.test(err.message));
  });

  it('should propagate errors for unsupported PRF algorithm', function () {
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        rsaKeyPair.privateKey,
        password,
        { algorithm: 'aes128', prfAlgorithm: 'sha999' }
      );
    }, err => err instanceof Error && /Unsupported PRF algorithm/.test(err.message));
  });

  it('should throw TypeError when password is null (standard mode)', function () {
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        rsaKeyPair.privateKey,
        null,
        {}
      );
    }, err => err instanceof TypeError);
  });

  it('should throw TypeError when password is undefined (standard mode)', function () {
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        rsaKeyPair.privateKey,
        undefined,
        {}
      );
    }, err => err instanceof TypeError);
  });

  it('should throw TypeError when password is a non‑string object (standard mode)', function () {
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        rsaKeyPair.privateKey,
        {},
        {}
      );
    }, err => err instanceof TypeError);
  });

  it('should throw TypeError when options is a string', function () {
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        rsaKeyPair.privateKey,
        password,
        "invalidOptionsString"
      );
    }, err => err instanceof Error);
  });

  it('should handle null options gracefully (treated as default)', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      rsaKeyPair.privateKey,
      password,
      null
    );
    assert.ok(pem.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----'), 'PEM header missing');
  });

  it('should throw TypeError when rsaKey is null', function () {
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        null,
        password,
        {}
      );
    }, err => err instanceof TypeError);
  });

  it('should throw TypeError when rsaKey is undefined', function () {
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        undefined,
        password,
        {}
      );
    }, err => err instanceof TypeError);
  });

  // -------------------------------------------------------------------------
  // Parameterised legacy‑mode tests for several algorithms
  // -------------------------------------------------------------------------
  const legacyTestCases = [
    { name: 'AES-128-CBC', opt: 'aes128', ivBytes: 16 },
    { name: 'DES-CBC', opt: 'des', ivBytes: 8 },
    { name: 'DES-EDE3-CBC', opt: '3des', ivBytes: 8 }
  ];

  legacyTestCases.forEach(testCase => {
    it(`should encrypt legacy PEM with ${testCase.name} and be decryptable`, function () {
      const pem = node_forge.pki.encryptRsaPrivateKey(
        rsaKeyPair.privateKey,
        password,
        { legacy: true, algorithm: testCase.opt }
      );

      // Header must be RSA PRIVATE KEY
      assert.ok(pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'), 'Legacy PEM header missing');

      // DEK‑Info line
      const { algorithm, ivHex } = getDekInfo(pem);
      assert.strictEqual(algorithm, testCase.name, 'DEK‑Info algorithm mismatch');
      assert.strictEqual(ivHex.length, testCase.ivBytes * 2, 'IV length mismatch');

      // Decrypt and compare key material
      const decrypted = node_forge.pki.decryptRsaPrivateKey(pem, password);
      assert.ok(decrypted, 'Legacy decryption returned null');
      assert.ok(decrypted.n.equals(rsaKeyPair.privateKey.n), 'Modulus mismatch');
      assert.ok(decrypted.d.equals(rsaKeyPair.privateKey.d), 'Private exponent mismatch');
    });
  });

  it('should throw for unsupported algorithm in legacy mode (rc4)', function () {
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        rsaKeyPair.privateKey,
        password,
        { legacy: true, algorithm: 'rc4' }
      );
    }, err => err instanceof Error && /unsupported encryption algorithm/.test(err.message));
  });

  it('should throw when algorithm is omitted in legacy mode (undefined)', function () {
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        rsaKeyPair.privateKey,
        password,
        { legacy: true } // algorithm missing → undefined
      );
    }, err => err instanceof Error && /unsupported encryption algorithm/.test(err.message));
  });

  it('should ignore extra options (count, saltSize, unused) in legacy mode', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      rsaKeyPair.privateKey,
      password,
      {
        legacy: true,
        algorithm: 'aes128',
        count: 5000,
        saltSize: 16,
        unused: 'value'
      }
    );

    const { algorithm } = getDekInfo(pem);
    assert.strictEqual(algorithm, 'AES-128-CBC', 'Algorithm should be AES-128-CBC');
    // Ensure PEM is still well‑formed
    assert.ok(pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'), 'Header missing');
  });

  it('should round‑trip legacy PEM encrypted with 3DES', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      rsaKeyPair.privateKey,
      password,
      { legacy: true, algorithm: '3des' }
    );

    const decrypted = node_forge.pki.decryptRsaPrivateKey(pem, password);
    assert.ok(decrypted, 'Legacy 3DES decryption returned null');
    assert.ok(decrypted.n.equals(rsaKeyPair.privateKey.n), 'Modulus mismatch after 3DES round‑trip');
    assert.ok(decrypted.d.equals(rsaKeyPair.privateKey.d), 'Private exponent mismatch after 3DES round‑trip');
  });

  it('should accept an empty password in legacy mode (DES-CBC)', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      rsaKeyPair.privateKey,
      '',
      { legacy: true, algorithm: 'des' }
    );

    const { algorithm } = getDekInfo(pem);
    assert.strictEqual(algorithm, 'DES-CBC', 'Algorithm should be DES-CBC');
    // Decrypt with empty password – should succeed
    const decrypted = node_forge.pki.decryptRsaPrivateKey(pem, '');
    assert.ok(decrypted, 'Decryption with empty password failed');
    assert.ok(decrypted.n.equals(rsaKeyPair.privateKey.n), 'Modulus mismatch');
  });

  it('should throw when algorithm is a non‑string (number) in legacy mode', function () {
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        rsaKeyPair.privateKey,
        password,
        { legacy: true, algorithm: 123 }
      );
    }, err => err instanceof Error && /unsupported encryption algorithm/.test(err.message));
  });

  it('should throw when algorithm is an empty string in legacy mode', function () {
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        rsaKeyPair.privateKey,
        password,
        { legacy: true, algorithm: '' }
      );
    }, err => err instanceof Error && /unsupported encryption algorithm/.test(err.message));
  });
});
