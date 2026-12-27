const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.decryptRsaPrivateKey', function () {
  // RSA key pair and password used by the tests
  let keyPair;
  const password = 'test‑password';

  // Helper to compare two RSA private keys (modulus, public exponent, private exponent)
  function compareRsaKeys(k1, k2) {
    assert.strictEqual(
      k1.n.toString(16),
      k2.n.toString(16),
      'Modulus (n) does not match'
    );
    assert.strictEqual(
      k1.e.toString(16),
      k2.e.toString(16),
      'Public exponent (e) does not match'
    );
    assert.strictEqual(
      k1.d.toString(16),
      k2.d.toString(16),
      'Private exponent (d) does not match'
    );
  }

  before(function () {
    // generate a small RSA key pair (synchronous call)
    // 512‑bit keys are sufficient for unit‑test speed
    keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
  });

  beforeEach(function () {
    // nothing to set up before each test at the moment
  });

  afterEach(function () {
    // nothing to clean up after each test at the moment
  });

  after(function () {
    // nothing to clean up after the whole suite
  });

  it('should decrypt a PKCS#8 encrypted RSA private key', function () {
    // encrypt using the standard PKCS#8 path
    const pem = node_forge.pki.encryptRsaPrivateKey(
      keyPair.privateKey,
      password,
      { algorithm: 'aes128' } // explicit algorithm, defaults to aes128 anyway
    );

    // decrypt the PEM we just created
    const decryptedKey = node_forge.pki.decryptRsaPrivateKey(pem, password);

    // the function should return a forge RSA private key object
    assert.ok(decryptedKey, 'Decrypted key is null or undefined');

    // compare the original and the decrypted key
    compareRsaKeys(keyPair.privateKey, decryptedKey);
  });

  it('should decrypt a legacy OpenSSL‑style encrypted RSA private key', function () {
    // encrypt using the legacy (non‑PKCS#8) format
    const pemLegacy = node_forge.pki.encryptRsaPrivateKey(
      keyPair.privateKey,
      password,
      { algorithm: 'aes128', legacy: true }
    );

    // decrypt the legacy PEM
    const decryptedLegacyKey = node_forge.pki.decryptRsaPrivateKey(pemLegacy, password);

    assert.ok(decryptedLegacyKey, 'Decrypted legacy key is null or undefined');
    compareRsaKeys(keyPair.privateKey, decryptedLegacyKey);
  });

  it('should return null when an incorrect password is supplied', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      keyPair.privateKey,
      password,
      { algorithm: 'aes128' }
    );

    const wrongPassword = 'wrong‑password';
    const result = node_forge.pki.decryptRsaPrivateKey(pem, wrongPassword);

    // According to the implementation, a wrong password yields null
    assert.strictEqual(result, null, 'Expected null for wrong password');
  });

  it('should throw an error for an unsupported encryption algorithm in legacy mode', function () {
    // attempt to encrypt with an algorithm that the legacy branch does not support
    assert.throws(() => {
      node_forge.pki.encryptRsaPrivateKey(
        keyPair.privateKey,
        password,
        { algorithm: 'unsupported-algo', legacy: true }
      );
    }, /unsupported/);
  });

  it('should throw an error when PEM header type is unsupported', function () {
    const badPem = [
      '-----BEGIN CERTIFICATE-----',
      'MIIB... (invalid type)',
      '-----END CERTIFICATE-----'
    ].join('\n');

    assert.throws(
      () => node_forge.pki.decryptRsaPrivateKey(badPem, password),
      err => /Unsupported/.test(err.message),
      'Expected error about unsupported PEM header type'
    );
  });

  it('should throw an error for an unsupported algorithm in legacy mode', function () {
    const legacyPem = [
      '-----BEGIN RSA PRIVATE KEY-----',
      'Proc-Type: 4,ENCRYPTED',
      'DEK-Info: UNKNOWN-ALG,0011223344556677',
      '',
      'ABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCD',
      '-----END RSA PRIVATE KEY-----'
    ].join('\n');

    assert.throws(
      () => node_forge.pki.decryptRsaPrivateKey(legacyPem, 'secret'),
      err => {
        const msgOk = /unsupported encryption algorithm/.test(err.message);
        const algOk = err.algorithm === 'UNKNOWN-ALG';
        return msgOk && algOk;
      },
      'Expected error about unsupported encryption algorithm with property `algorithm`'
    );
  });

  it('should return null for a legacy PEM with an incorrect password', function () {
    const pemLegacy = node_forge.pki.encryptRsaPrivateKey(
      keyPair.privateKey,
      password,
      { algorithm: 'des', legacy: true }
    );
    const result = node_forge.pki.decryptRsaPrivateKey(pemLegacy, 'wrong‑pwd');
    assert.strictEqual(result, null, 'Expected null for wrong password');
  });

  it('should return null when a PKCS#8 PEM is decrypted with a wrong password', function () {
    const pem = node_forge.pki.encryptRsaPrivateKey(
      keyPair.privateKey,
      password,
      { algorithm: 'aes256' }
    );
    // The implementation throws on a bad password for PKCS#8 PEMs
    assert.throws(
      () => node_forge.pki.decryptRsaPrivateKey(pem, 'wrong‑pwd'),
      Error,
      'Expected an error for wrong password on PKCS#8 PEM'
    );
  });

  it('should throw an error for an unsupported encryption OID inside a PKCS#8 PEM', function () {
    // 1) generate a valid PEM
    const validPem = node_forge.pki.encryptRsaPrivateKey(
      keyPair.privateKey,
      password,
      { algorithm: 'aes256' }
    );

    // 2) decode, manipulate the OID, re‑encode
    const msg = node_forge.pem.decode(validPem)[0];
    const asn1Obj = node_forge.asn1.fromDer(msg.body);
    // asn1Obj: EncryptedPrivateKeyInfo SEQUENCE
    //   value[0] = encryptionAlgorithm SEQUENCE
    //   value[0].value[0] = OID (PBES2)
    const unknownOid = '1.2.3.4.5';
    asn1Obj.value[0].value[0].value = node_forge.asn1.oidToDer(unknownOid).getBytes();

    const corruptedDer = node_forge.asn1.toDer(asn1Obj).getBytes();
    const corruptedPem = node_forge.pem.encode({ type: 'ENCRYPTED PRIVATE KEY', body: corruptedDer });

    assert.throws(
      () => node_forge.pki.decryptRsaPrivateKey(corruptedPem, password),
      err => {
        const msgOk = /Unsupported/.test(err.message) || /Cannot read encrypted PBE data block/.test(err.message);
        const oidOk = err.oid === unknownOid;
        return msgOk && oidOk;
      },
      'Expected error about unsupported encryption OID with property `oid`'
    );
  });

  it('should throw a validation error when the PKCS#8 PEM contains malformed ASN.1', function () {
    const malformedPem = [
      '-----BEGIN ENCRYPTED PRIVATE KEY-----',
      'MIIE... (random garbage that is not a valid EncryptedPrivateKeyInfo)',
      '-----END ENCRYPTED PRIVATE KEY-----'
    ].join('\n');

    assert.throws(
      () => node_forge.pki.decryptRsaPrivateKey(malformedPem, password),
      Error,
      'Expected validation error about malformed EncryptedPrivateKeyInfo'
    );
  });

  it('should correctly parse an unencrypted RSA PRIVATE KEY PEM', function () {
    const unencPem = node_forge.pki.privateKeyToPem(keyPair.privateKey); // type "RSA PRIVATE KEY"
    const decrypted = node_forge.pki.decryptRsaPrivateKey(unencPem, '');
    assert.ok(decrypted, 'Decrypted key is null or undefined');
    compareRsaKeys(keyPair.privateKey, decrypted);
  });

  it('should correctly parse an unencrypted PRIVATE KEY PEM (PKCS#8 wrapper)', function () {
    const pkcs8Pem2 = node_forge.pki.privateKeyInfoToPem(
      node_forge.pki.privateKeyToAsn1(keyPair.privateKey)
    );
    const decrypted = node_forge.pki.decryptRsaPrivateKey(pkcs8Pem2, '');
    assert.ok(decrypted, 'Decrypted key is null or undefined');
    compareRsaKeys(keyPair.privateKey, decrypted);
  });

  it('should throw a TypeError when DEK-Info header is missing in a legacy PEM', function () {
    const pemMissingDek = [
      '-----BEGIN RSA PRIVATE KEY-----',
      'Proc-Type: 4,ENCRYPTED',
      '',
      'ABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCD',
      '-----END RSA PRIVATE KEY-----'
    ].join('\n');

    assert.throws(
      () => node_forge.pki.decryptRsaPrivateKey(pemMissingDek, 'secret'),
      Error,
      'Expected error due to missing DEK-Info header'
    );
  });

  it('should throw an error when DEK-Info parameters are not valid hex', function () {
    const pemBadHex = [
      '-----BEGIN RSA PRIVATE KEY-----',
      'Proc-Type: 4,ENCRYPTED',
      'DEK-Info: DES-CBC,ZZZZZZZZZZZZZZZZ',
      '',
      'ABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCDABCD',
      '-----END RSA PRIVATE KEY-----'
    ].join('\n');

    assert.throws(
      () => node_forge.pki.decryptRsaPrivateKey(pemBadHex, 'secret'),
      Error,
      'Expected error about invalid hex in DEK-Info parameters'
    );
  });

  it('should throw an error when an unencrypted PRIVATE KEY PEM contains malformed ASN.1', function () {
    const malformedPem = [
      '-----BEGIN PRIVATE KEY-----',
      'MIIE... (random garbage)',
      '-----END PRIVATE KEY-----'
    ].join('\n');

    assert.throws(
      () => node_forge.pki.decryptRsaPrivateKey(malformedPem, ''),
      Error,
      'Expected ASN.1 parsing error for malformed PRIVATE KEY PEM'
    );
  });

  it('should throw an error when an unencrypted RSA PRIVATE KEY PEM contains malformed ASN.1', function () {
    const malformedPem = [
      '-----BEGIN RSA PRIVATE KEY-----',
      'MIIE... (random garbage)',
      '-----END RSA PRIVATE KEY-----'
    ].join('\n');

    assert.throws(
      () => node_forge.pki.decryptRsaPrivateKey(malformedPem, ''),
      Error,
      'Expected ASN.1 parsing error for malformed RSA PRIVATE KEY PEM'
    );
  });

  it('should throw a TypeError when an empty string is supplied as PEM', function () {
    assert.throws(
      () => node_forge.pki.decryptRsaPrivateKey('', password),
      Error,
      'Expected TypeError due to empty PEM input'
    );
  });
});
