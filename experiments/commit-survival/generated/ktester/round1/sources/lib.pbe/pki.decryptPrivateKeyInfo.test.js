const assert = require('assert');
const forge = require('node-forge');
const pki = forge.pki;

/**
 * Helper to encrypt a PrivateKeyInfo ASN.1 object.
 * Returns the EncryptedPrivateKeyInfo ASN.1 object.
 *
 * @param {Object} info      PrivateKeyInfo ASN.1 object
 * @param {string} password  Password to encrypt with
 * @param {string} alg       Encryption algorithm identifier understood by forge
 * @param {Object} [opts]    Additional options passed to encryptPrivateKeyInfo
 * @returns {Object}        EncryptedPrivateKeyInfo ASN.1 object
 */
function encrypt(info, password, alg, opts = {}) {
  return pki.encryptPrivateKeyInfo(info, password, {
    algorithm: alg,
    ...opts,
  });
}

/**
 * Helper to encrypt using RC2‑40‑CBC (PKCS#12 style).
 * Forge expects the RC2 key length (in bytes) to be supplied.
 *
 * @param {Object} info      PrivateKeyInfo ASN.1 object
 * @param {string} password  Password to encrypt with
 * @returns {Object}        EncryptedPrivateKeyInfo ASN.1 object
 */
function encryptRC2(info, password) {
  // RC2‑40‑CBC uses a 5‑byte (40‑bit) key.
  return pki.encryptPrivateKeyInfo(info, password, {
    algorithm: 'rc2',
    rc2: { keyLength: 5 },
  });
}

describe('pki.decryptPrivateKeyInfo', function () {
  // Passwords used in the tests
  const GOOD_PASSWORD = 'correct horse battery staple';
  const BAD_PASSWORD = 'wrong password';

  // Holds the encrypted ASN.1 structure produced before each test
  let encryptedInfo = null;
  // Holds the original PrivateKeyInfo ASN.1 object for comparison
  let originalInfo = null;

  before(function () {
    // Generate a small RSA key pair synchronously (512‑bit is sufficient for testing)
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const rsaKey = keypair.privateKey;
    // Convert RSA key to PrivateKeyInfo ASN.1 object
    originalInfo = forge.pki.privateKeyToAsn1(rsaKey);
  });

  beforeEach(function () {
    // Encrypt the PrivateKeyInfo using the good password.
    // Use default options (AES-128, iteration count, etc.).
    encryptedInfo = forge.pki.encryptPrivateKeyInfo(
      originalInfo,
      GOOD_PASSWORD,
      { algorithm: 'aes128' } // explicit to keep deterministic
    );
  });

  afterEach(function () {
    // Clean up references
    encryptedInfo = null;
  });

  it('should successfully decrypt a correctly encrypted PrivateKeyInfo', function () {
    const decryptedInfo = forge.pki.decryptPrivateKeyInfo(
      encryptedInfo,
      GOOD_PASSWORD
    );
    // Ensure we got a result
    assert.ok(decryptedInfo, 'Decryption returned null or undefined');

    // Compare DER encodings of the original and decrypted ASN.1 structures
    const originalDer = forge.asn1.toDer(originalInfo).getBytes();
    const decryptedDer = forge.asn1.toDer(decryptedInfo).getBytes();
    assert.strictEqual(
      decryptedDer,
      originalDer,
      'Decrypted PrivateKeyInfo does not match the original'
    );
  });

  it('should return null when an incorrect password is supplied', function () {
    const result = forge.pki.decryptPrivateKeyInfo(
      encryptedInfo,
      BAD_PASSWORD
    );
    assert.strictEqual(
      result,
      null,
      'Decryption with a bad password should return null'
    );
  });

  it('should throw an error when provided an invalid ASN.1 object', function () {
    // Create a deliberately malformed ASN.1 object (e.g., an INTEGER)
    const malformed = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.INTEGER,
      false,
      '\x01'
    );

    assert.throws(
      () => {
        forge.pki.decryptPrivateKeyInfo(malformed, GOOD_PASSWORD);
      },
      err => err instanceof Error && /Cannot read encrypted private key/.test(err.message),
      'Expected an error due to invalid EncryptedPrivateKeyInfo structure'
    );
  });

  it('should successfully decrypt PKCS#12 EncryptedPrivateKeyInfo using 3DES', function () {
    const enc = encrypt(originalInfo, GOOD_PASSWORD, '3des');
    const dec = pki.decryptPrivateKeyInfo(enc, GOOD_PASSWORD);
    assert.ok(dec, 'Decryption returned null');
    assert.strictEqual(
      forge.asn1.toDer(dec).getBytes(),
      forge.asn1.toDer(originalInfo).getBytes(),
      'Decrypted PrivateKeyInfo does not match the original'
    );
  });

  it('should successfully decrypt PBES2 EncryptedPrivateKeyInfo using AES‑192', function () {
    const enc = encrypt(originalInfo, GOOD_PASSWORD, 'aes192');
    const dec = pki.decryptPrivateKeyInfo(enc, GOOD_PASSWORD);
    assert.ok(dec);
    assert.strictEqual(
      forge.asn1.toDer(dec).getBytes(),
      forge.asn1.toDer(originalInfo).getBytes()
    );
  });

  it('should successfully decrypt PBES2 EncryptedPrivateKeyInfo using AES‑256', function () {
    const enc = encrypt(originalInfo, GOOD_PASSWORD, 'aes256');
    const dec = pki.decryptPrivateKeyInfo(enc, GOOD_PASSWORD);
    assert.ok(dec);
    assert.strictEqual(
      forge.asn1.toDer(dec).getBytes(),
      forge.asn1.toDer(originalInfo).getBytes()
    );
  });

  it('should successfully decrypt PBES2 EncryptedPrivateKeyInfo using DES', function () {
    const enc = encrypt(originalInfo, GOOD_PASSWORD, 'des');
    const dec = pki.decryptPrivateKeyInfo(enc, GOOD_PASSWORD);
    assert.ok(dec);
    assert.strictEqual(
      forge.asn1.toDer(dec).getBytes(),
      forge.asn1.toDer(originalInfo).getBytes()
    );
  });

  it('should successfully decrypt PKCS#12 EncryptedPrivateKeyInfo using RC2‑40‑CBC', function () {
    const enc = encryptRC2(originalInfo, GOOD_PASSWORD);
    const dec = pki.decryptPrivateKeyInfo(enc, GOOD_PASSWORD);
    assert.ok(dec);
    assert.strictEqual(
      forge.asn1.toDer(dec).getBytes(),
      forge.asn1.toDer(originalInfo).getBytes()
    );
  });

  it('should decrypt PBES2 EncryptedPrivateKeyInfo using non‑default PRF (SHA‑256)', function () {
    const enc = encrypt(originalInfo, GOOD_PASSWORD, 'aes128', { prfAlgorithm: 'sha256' });
    const dec = pki.decryptPrivateKeyInfo(enc, GOOD_PASSWORD);
    assert.ok(dec);
    assert.strictEqual(
      forge.asn1.toDer(dec).getBytes(),
      forge.asn1.toDer(originalInfo).getBytes()
    );
  });

  it('should throw an error for an unsupported PRF OID in PBES2 parameters', function () {
    // Start with a PBES2 structure that *does* contain a PRF field (SHA‑256)
    const enc = encrypt(originalInfo, GOOD_PASSWORD, 'aes128', { prfAlgorithm: 'sha256' });

    // Navigate to the PRF OID and replace it with an unknown OID.
    const pbes2Params = enc.value[0].value[1];                // PBES2‑params
    const kdfSeq = pbes2Params.value[0];                    // keyDerivationFunc
    const pbkdf2Params = kdfSeq.value[1];                   // PBKDF2‑params
    const prfSeq = pbkdf2Params.value[3];                   // prf SEQ
    const prfOidObj = prfSeq.value[0];                      // OID object
    prfOidObj.value = forge.asn1.oidToDer('1.2.3.4.5.6').getBytes();

    assert.throws(
      () => pki.decryptPrivateKeyInfo(enc, GOOD_PASSWORD),
      err => err instanceof Error && /Unsupported PRF OID/.test(err.message),
      'Expected error for unsupported PRF OID'
    );
  });

  it('should throw an error for an unsupported outer encryption OID', function () {
    const enc = encrypt(originalInfo, GOOD_PASSWORD, 'aes128');
    // Replace the outer encryptionAlgorithm OID (pkcs5PBES2) with an unknown OID.
    enc.value[0].value[0].value = forge.asn1.oidToDer('1.2.3.4.5').getBytes();

    assert.throws(
      () => pki.decryptPrivateKeyInfo(enc, GOOD_PASSWORD),
      err => err instanceof Error && /Unsupported OID/.test(err.message),
      'Expected error for unsupported outer OID'
    );
  });

  it('should return null when password is null', function () {
    const enc = encrypt(originalInfo, GOOD_PASSWORD, 'aes128');
    const result = pki.decryptPrivateKeyInfo(enc, null);
    assert.strictEqual(result, null, 'Expected null result for null password');
  });

  it('should throw a validation error when PKCS#12 iteration count is missing', function () {
    const enc = encrypt(originalInfo, GOOD_PASSWORD, '3des');
    // The PKCS#12 params are at enc.value[0].value[1]; remove the iteration count.
    const pkcs12Params = enc.value[0].value[1];
    pkcs12Params.value.splice(1, 1); // remove the INTEGER node

    assert.throws(
      () => pki.decryptPrivateKeyInfo(enc, GOOD_PASSWORD),
      err => err instanceof Error && /Cannot read encrypted private key/.test(err.message),
      'Expected validation error due to missing iteration count'
    );
  });

  it('should throw an error for an unsupported KDF OID in PBES2 parameters', function () {
    const enc = encrypt(originalInfo, GOOD_PASSWORD, 'aes128');
    // Replace the KDF OID (pkcs5PBKDF2) with an unknown OID.
    const pbes2Params = enc.value[0].value[1];
    const kdfSeq = pbes2Params.value[0];
    const kdfOidObj = kdfSeq.value[0];
    kdfOidObj.value = forge.asn1.oidToDer('1.2.3.4.5').getBytes();

    assert.throws(
      () => pki.decryptPrivateKeyInfo(enc, GOOD_PASSWORD),
      err => err instanceof Error && /Unsupported key derivation function OID/.test(err.message),
      'Expected error for unsupported KDF OID'
    );
  });

  it('should throw an error for an unsupported encryption scheme OID in PBES2 parameters', function () {
    const enc = encrypt(originalInfo, GOOD_PASSWORD, 'aes128');
    // Replace the encryption scheme OID (aes128-CBC) with an unknown OID.
    const pbes2Params = enc.value[0].value[1];
    const encSchemeSeq = pbes2Params.value[1];
    const encOidObj = encSchemeSeq.value[0];
    encOidObj.value = forge.asn1.oidToDer('1.2.3.4.6').getBytes();

    assert.throws(
      () => pki.decryptPrivateKeyInfo(enc, GOOD_PASSWORD),
      err => err instanceof Error && /Unsupported encryption scheme OID/.test(err.message),
      'Expected error for unsupported encryption scheme OID'
    );
  });
});
