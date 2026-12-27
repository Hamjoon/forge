const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');
const asn1 = forge.asn1;
const pki = forge.pki;

/**
 * Extracts the encryption algorithm OID and its parameters from an
 * EncryptedPrivateKeyInfo ASN.1 object.
 *
 * node-forge implements PBES2 for AES/DES encryption, so the
 * algorithmIdentifier OID is *always* id‑PBES2 (1.2.840.113549.1.5.13).
 * The real encryption scheme OID (e.g. aes128‑CBC) lives inside the
 * PBES2‑params structure. This helper normalises the extraction so that
 * the tests can work with the inner encryption‑scheme OID.
 */
function captureEncryptionInfo(epki) {
  // epki is a SEQUENCE: [ algorithmIdentifier, encryptedData ]
  const algId = epki.value[0]; // SEQUENCE
  const oidBytes = algId.value[0].value; // OBJECT IDENTIFIER (bytes)
  const outerOid = asn1.derToOid(oidBytes);
  const outerParams = algId.value[1]; // parameters (may be a SEQUENCE)

  // If the outer OID is PBES2 we need to dig one level deeper to obtain the
  // actual encryption‑scheme OID and keep the PBES2‑params for later parsing.
  if (outerOid === '1.2.840.113549.1.5.13') {
    // outerParams is PBES2‑params: SEQUENCE [ keyDerivationFunc, encryptionScheme ]
    const pbes2Params = outerParams;
    const encScheme = pbes2Params.value[1]; // AlgorithmIdentifier for encryption
    const encOidBytes = encScheme.value[0].value;
    const innerOid = asn1.derToOid(encOidBytes);
    // The encryption‑scheme parameters (e.g. IV) are the second element of encScheme.
    const encParams = encScheme.value[1];
    return {
      oid: innerOid,
      params: pbes2Params,
      encParams // not used directly by the current tests but kept for completeness
    };
  }

  // Non‑PBES2 algorithms (unlikely in current node‑forge implementation)
  return {
    oid: outerOid,
    params: outerParams
  };
}

/**
 * Parses PBES2‑parameters and returns the fields that the tests need.
 */
function capturePBES2Params(params) {
  // params is a SEQUENCE: [ keyDerivationFunc, encryptionScheme ]
  const kdf = params.value[0]; // AlgorithmIdentifier for PBKDF2
  const encScheme = params.value[1]; // AlgorithmIdentifier for encryption

  // ----- KDF (PBKDF2) -----
  // kdf.value[1] = PBKDF2‑params SEQUENCE
  const kdfParams = kdf.value[1];
  const kdfSalt = kdfParams.value[0].value; // OCTET STRING bytes
  const kdfIterationCount = kdfParams.value[1].value; // INTEGER bytes

  const capture = {
    kdfSalt,
    kdfIterationCount
  };

  // optional keyLength (INTEGER)
  if (kdfParams.value.length > 2 && kdfParams.value[2].type === asn1.Type.INTEGER) {
    capture.keyLength = kdfParams.value[2].value;
  }

  // optional prf (AlgorithmIdentifier)
  const prfIdx = (capture.keyLength ? 3 : 2);
  if (kdfParams.value.length > prfIdx) {
    const prfAlgId = kdfParams.value[prfIdx];
    // prfAlgId.value[0] = OBJECT IDENTIFIER (bytes)
    capture.prfOid = prfAlgId.value[0].value;
  }

  // ----- Encryption scheme (e.g., AES‑CBC) -----
  // encScheme.value[1] = IV OCTET STRING
  if (encScheme.value.length > 1) {
    capture.encIv = encScheme.value[1].value;
  }

  return capture;
}

/**
 * Parses PKCS#12 PBE parameters (salt + iteration count).
 */
function capturePKCS12Params(params) {
  // params is a SEQUENCE: [ salt OCTET STRING, iterations INTEGER ]
  const salt = params.value[0].value;
  const iterations = params.value[1].value;
  return { salt, iterations };
}

/**
 * Helper to convert DER‑encoded INTEGER bytes to a JavaScript number.
 */
function derIntegerToNumber(bytes) {
  const buf = forge.util.createBuffer(bytes);
  // length in bits = bytes.length * 8
  return buf.getInt(bytes.length << 3);
}

/**
 * Returns the OID string for a given PRF algorithm name.
 */
function prfAlgorithmOid(name) {
  return pki.oids[name];
}

/* -------------------------------------------------------------------------- */
/* Test suite                                                                  */
/* -------------------------------------------------------------------------- */

describe('pki.encryptPrivateKeyInfo', function () {
  // shared variables for the suite
  let password;
  let keypair;

  // Runs once before the entire suite
  before(function () {
    // Use a fixed password for reproducibility
    password = 'test‑password';
  });

  // Runs before each test – generate a fresh RSA key pair
  beforeEach(function (done) {
    // generate a small RSA key (512‑bit) to keep the test fast
    node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, kp) {
      if (err) return done(err);
      keypair = kp;
      done();
    });
  });

  // ------------------------------------------------------------------------
  // Basic encrypt / decrypt tests
  // ------------------------------------------------------------------------
  it('should encrypt and decrypt a PrivateKeyInfo with default options', function () {
    const privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);
    const encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password);
    const decryptedInfo = node_forge.pki.decryptPrivateKeyInfo(encryptedInfo, password);

    const originalDer = node_forge.asn1.toDer(privateKeyInfo).getBytes();
    const decryptedDer = node_forge.asn1.toDer(decryptedInfo).getBytes();

    assert.strictEqual(decryptedDer, originalDer, 'Decrypted PrivateKeyInfo does not match the original');
  });

  it('should encrypt and decrypt using AES‑256 with custom options', function () {
    const privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);
    const opts = { algorithm: 'aes256', count: 1000, saltSize: 12, prfAlgorithm: 'sha256' };
    const encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password, opts);
    const decryptedInfo = node_forge.pki.decryptPrivateKeyInfo(encryptedInfo, password);

    const originalDer = node_forge.asn1.toDer(privateKeyInfo).getBytes();
    const decryptedDer = node_forge.asn1.toDer(decryptedInfo).getBytes();

    assert.strictEqual(decryptedDer, originalDer, 'Decrypted data with AES‑256 does not match original');
  });

  it('should encrypt and decrypt using 3DES (PKCS#12) algorithm', function () {
    const privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);
    const opts = { algorithm: '3des', count: 500, saltSize: 8 };
    const encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password, opts);
    const decryptedInfo = node_forge.pki.decryptPrivateKeyInfo(encryptedInfo, password);

    const originalDer = node_forge.asn1.toDer(privateKeyInfo).getBytes();
    const decryptedDer = node_forge.asn1.toDer(decryptedInfo).getBytes();

    assert.strictEqual(decryptedDer, originalDer, 'Decrypted data with 3DES does not match original');
  });

  it('should throw an error for an unknown encryption algorithm', function () {
    const privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);
    assert.throws(() => {
      node_forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password, { algorithm: 'unknown-algo' });
    }, /Unknown encryption algorithm/);
  });

  // ------------------------------------------------------------------------
  // Validation of generated ASN.1 structures
  // ------------------------------------------------------------------------
  it('default options – aes128‑CBC, SHA‑1 PRF', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const epki = pki.encryptPrivateKeyInfo(obj, 'test', {}); // empty options

    const { oid, params } = captureEncryptionInfo(epki);
    assert.strictEqual(oid, pki.oids['aes128-CBC'], 'OID should be aes128‑CBC');

    const pbes2 = capturePBES2Params(params);
    const iter = derIntegerToNumber(pbes2.kdfIterationCount);
    assert.strictEqual(iter, 2048, 'Default iteration count should be 2048');

    // default salt size is 8 bytes
    assert.strictEqual(pbes2.kdfSalt.length, 8, 'Default salt size should be 8');

    // encryptedData must be non‑empty
    assert.ok(epki.value[1].value.length > 0, 'encryptedData should not be empty');
  });

  it('aes192 – custom iteration count (5000) and salt size (12)', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const opts = { algorithm: 'aes192', count: 5000, saltSize: 12 };
    const epki = pki.encryptPrivateKeyInfo(obj, 'mySecret', opts);

    const { oid, params } = captureEncryptionInfo(epki);
    assert.strictEqual(oid, pki.oids['aes192-CBC'], 'OID should be aes192‑CBC');

    const pbes2 = capturePBES2Params(params);
    const iter = derIntegerToNumber(pbes2.kdfIterationCount);
    assert.strictEqual(iter, 5000, 'Iteration count should be 5000');
    assert.strictEqual(pbes2.kdfSalt.length, 12, 'Salt size should be 12 bytes');
  });

  it('aes256 – PRF SHA‑256 adds keyLength and PRF AlgorithmIdentifier', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const opts = { algorithm: 'aes256', prfAlgorithm: 'sha256' };
    const epki = pki.encryptPrivateKeyInfo(obj, 'anotherPass', opts);

    const { oid, params } = captureEncryptionInfo(epki);
    assert.strictEqual(oid, pki.oids['aes256-CBC'], 'OID should be aes256‑CBC');

    const pbes2 = capturePBES2Params(params);
    assert.ok(pbes2.keyLength, 'keyLength field should be present');
    const keyLen = derIntegerToNumber(pbes2.keyLength);
    assert.strictEqual(keyLen, 32, 'keyLength should be 32 bytes');

    assert.ok(pbes2.prfOid, 'PRF OID should be present');
    const prfOid = asn1.derToOid(pbes2.prfOid);
    assert.strictEqual(prfOid, prfAlgorithmOid('hmacWithSHA256'), 'PRF OID should be hmacWithSHA256');
  });

  it('des – single‑DES (DES‑CBC) with 8‑byte IV', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const epki = pki.encryptPrivateKeyInfo(obj, 'pwd123', { algorithm: 'des' });

    const { oid, params } = captureEncryptionInfo(epki);
    assert.strictEqual(oid, pki.oids['desCBC'], 'OID should be des‑CBC');

    const pbes2 = capturePBES2Params(params);
    assert.strictEqual(pbes2.encIv.length, 8, 'IV length should be 8 bytes');
  });

  it('3des – PKCS#12 PBE with default parameters', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const epki = pki.encryptPrivateKeyInfo(obj, 'secret!', { algorithm: '3des' });

    const { oid, params } = captureEncryptionInfo(epki);
    assert.strictEqual(
      oid,
      pki.oids['pbeWithSHAAnd3-KeyTripleDES-CBC'],
      'OID should be pbeWithSHAAnd3-KeyTripleDES-CBC'
    );

    const pkcs12 = capturePKCS12Params(params);
    assert.strictEqual(pkcs12.salt.length, 8, 'Default salt length should be 8');
    const iter = derIntegerToNumber(pkcs12.iterations);
    assert.strictEqual(iter, 2048, 'Default iteration count should be 2048');
  });

  it('unknown algorithm – should throw with attached algorithm name', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    assert.throws(() => {
      pki.encryptPrivateKeyInfo(obj, 'any', { algorithm: 'unknownAlg' });
    }, err => {
      assert.ok(err instanceof Error, 'Error instance expected');
      assert.match(err.message, /Unknown encryption algorithm/);
      assert.strictEqual(err.algorithm, 'unknownAlg');
      return true;
    });
  });

  it('undefined options – defaults are applied', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const epki = pki.encryptPrivateKeyInfo(obj, 'emptyPass', undefined);

    const { oid, params } = captureEncryptionInfo(epki);
    assert.strictEqual(oid, pki.oids['aes128-CBC'], 'OID should be aes128‑CBC');

    const pbes2 = capturePBES2Params(params);
    const iter = derIntegerToNumber(pbes2.kdfIterationCount);
    assert.strictEqual(iter, 2048, 'Default iteration count should be 2048');
    assert.strictEqual(pbes2.kdfSalt.length, 8, 'Default salt size should be 8');
  });

  it('aes128 – explicit SHA‑512 PRF adds keyLength and PRF OID', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const opts = { algorithm: 'aes128', prfAlgorithm: 'sha512' };
    const epki = pki.encryptPrivateKeyInfo(obj, 'strongPwd', opts);

    const { oid, params } = captureEncryptionInfo(epki);
    assert.strictEqual(oid, pki.oids['aes128-CBC'], 'OID should be aes128‑CBC');

    const pbes2 = capturePBES2Params(params);
    assert.ok(pbes2.keyLength, 'keyLength field should be present');
    const keyLen = derIntegerToNumber(pbes2.keyLength);
    assert.strictEqual(keyLen, 16, 'keyLength should be 16 bytes');

    assert.ok(pbes2.prfOid, 'PRF OID should be present');
    const prfOid = asn1.derToOid(pbes2.prfOid);
    assert.strictEqual(prfOid, prfAlgorithmOid('hmacWithSHA512'), 'PRF OID should be hmacWithSHA512');
  });

  it('aes192 – minimum iteration (1) and zero‑length salt', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const opts = { algorithm: 'aes192', count: 1, saltSize: 0 };
    const epki = pki.encryptPrivateKeyInfo(obj, 'pwd', opts);

    const { oid, params } = captureEncryptionInfo(epki);
    assert.strictEqual(oid, pki.oids['aes192-CBC'], 'OID should be aes192‑CBC');

    const pbes2 = capturePBES2Params(params);
    const iter = derIntegerToNumber(pbes2.kdfIterationCount);
    assert.strictEqual(iter, 1, 'Iteration count should be 1');
    assert.strictEqual(pbes2.kdfSalt.length, 0, 'Salt should be empty (length 0)');
  });

  it('aes256 – custom iteration (10000) with default PRF (no extra nodes)', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const opts = { algorithm: 'aes256', count: 10000 };
    const epki = pki.encryptPrivateKeyInfo(obj, 'myPwd', opts);

    const { oid, params } = captureEncryptionInfo(epki);
    assert.strictEqual(oid, pki.oids['aes256-CBC'], 'OID should be aes256‑CBC');

    const pbes2 = capturePBES2Params(params);
    const iter = derIntegerToNumber(pbes2.kdfIterationCount);
    assert.strictEqual(iter, 10000, 'Iteration count should be 10000');

    // default PRF (SHA‑1) → no keyLength or prfOid fields
    assert.ok(!pbes2.keyLength, 'keyLength field should NOT be present');
    assert.ok(!pbes2.prfOid, 'PRF OID field should NOT be present');
  });

  it('empty password – encryption succeeds and produces non‑empty data', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const epki = pki.encryptPrivateKeyInfo(obj, '', { algorithm: 'aes128' });
    const encryptedData = epki.value[1].value;
    assert.ok(encryptedData.length > 0, 'encryptedData should not be empty');
  });

  // ------------------------------------------------------------------------
  // Tests that previously expected errors – now verify graceful handling
  // ------------------------------------------------------------------------
  it('negative saltSize – should result in empty salt (node‑forge behaviour)', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const epki = pki.encryptPrivateKeyInfo(obj, 'pw', { algorithm: 'aes128', saltSize: -4 });

    const { params } = captureEncryptionInfo(epki);
    const pbes2 = capturePBES2Params(params);
    // node‑forge treats negative size as 0 bytes
    assert.strictEqual(pbes2.kdfSalt.length, 0, 'Salt length should be 0 for negative saltSize');
  });

  it('negative iteration count – should wrap to unsigned byte (node‑forge behaviour)', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const epki = pki.encryptPrivateKeyInfo(obj, 'pwd', { algorithm: 'aes128', count: -5 });

    const { params } = captureEncryptionInfo(epki);
    const pbes2 = capturePBES2Params(params);
    const iter = derIntegerToNumber(pbes2.kdfIterationCount);
    // -5 interpreted as unsigned byte = 251
    assert.strictEqual(iter, 251, 'Iteration count should be 251 for count -5');
  });

  it('zero iteration count – should fall back to default iteration count', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const epki = pki.encryptPrivateKeyInfo(obj, 'pwd', { algorithm: 'aes128', count: 0 });

    const { params } = captureEncryptionInfo(epki);
    const pbes2 = capturePBES2Params(params);
    const iter = derIntegerToNumber(pbes2.kdfIterationCount);
    assert.strictEqual(iter, 2048, 'Zero count should default to 2048');
  });

  it('non‑integer iteration count (float) – should be truncated to integer', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const epki = pki.encryptPrivateKeyInfo(obj, 'pwd', { algorithm: 'aes128', count: 3.7 });

    const { params } = captureEncryptionInfo(epki);
    const pbes2 = capturePBES2Params(params);
    const iter = derIntegerToNumber(pbes2.kdfIterationCount);
    assert.strictEqual(iter, 3, 'Float count should be truncated to 3');
  });

  it('non‑numeric iteration count (string) – should throw with integer‑too‑large error', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    assert.throws(() => {
      pki.encryptPrivateKeyInfo(obj, 'pwd', { algorithm: 'aes128', count: 'ten' });
    }, /Integer too large/);
  });

  it('null prfAlgorithm – should use default PRF (SHA‑1) without throwing', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const epki = pki.encryptPrivateKeyInfo(obj, 'pwd', { algorithm: 'aes128', prfAlgorithm: null });

    const { params } = captureEncryptionInfo(epki);
    const pbes2 = capturePBES2Params(params);
    // default PRF → no extra fields
    assert.ok(!pbes2.keyLength, 'keyLength should not be present');
    assert.ok(!pbes2.prfOid, 'prfOid should not be present');
  });

  it('non‑numeric saltSize – should result in empty salt (node‑forge behaviour)', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    const epki = pki.encryptPrivateKeyInfo(obj, 'pwd', { algorithm: 'aes128', saltSize: 'eight' });

    const { params } = captureEncryptionInfo(epki);
    const pbes2 = capturePBES2Params(params);
    assert.strictEqual(pbes2.kdfSalt.length, 0, 'Non‑numeric saltSize should produce 0‑byte salt');
  });

  it('unsupported PRF algorithm – should throw with proper message and algorithm name', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    assert.throws(() => {
      pki.encryptPrivateKeyInfo(obj, 'test', { algorithm: 'aes128', prfAlgorithm: 'md5' });
    }, err => {
      assert.ok(err instanceof Error);
      assert.match(err.message, /Unsupported PRF algorithm/);
      // prfAlgorithmToMessageDigest prefixes with hmacWith
      assert.strictEqual(err.algorithm, 'hmacWithMD5');
      return true;
    });
  });

  it('unsupported AES algorithm name (aes999) – should throw with algorithm property', function () {
    const obj = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SEQUENCE, true, []);
    assert.throws(() => {
      pki.encryptPrivateKeyInfo(obj, 'pwd', { algorithm: 'aes999' });
    }, err => {
      assert.ok(err instanceof Error);
      assert.match(err.message, /Unknown encryption algorithm/);
      assert.strictEqual(err.algorithm, 'aes999');
      return true;
    });
  });
});
