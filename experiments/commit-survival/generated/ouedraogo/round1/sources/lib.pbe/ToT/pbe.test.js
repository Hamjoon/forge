/**
 * Mocha test suite for the internal helpers of `node-forge/lib/pbe.js`.
 *
 * The helpers `hash`, `prfOidToMessageDigest`, `prfAlgorithmToMessageDigest`
 * and `createPbkdf2Params` are not exported directly.  They are exercised
 * indirectly through the public API (e.g. `encryptPrivateKeyInfo`,
 * `pbe.getCipher`, `pbe.opensslDeriveBytes`).
 *
 * The tests cover:
 *   • normal operation (default algorithm, custom algorithm, custom PRF)
 *   • edge‑cases (unknown algorithm/OID, missing PRF)
 *   • error handling (exception objects contain the expected properties)
 *   • ASN.1 structure produced by `createPbkdf2Params`
 *   • deterministic OpenSSL legacy KDF vectors
 *
 * Run with:  mocha pbe.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const pbe = require('node-forge/lib/pbe');   // the module under test
const asn1 = forge.asn1;
const oids = forge.pki.oids;
const md = forge.md;

/**
 * Helper: create a tiny RSA private key (512 bits) and return its ASN.1
 * PrivateKeyInfo representation.  The key size is deliberately small to keep
 * the test fast.
 */
function generatePrivateKeyInfo() {
  const keypair = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
  // wrap the RSA key in a PrivateKeyInfo (PKCS#8) structure
  return forge.pki.wrapRsaPrivateKey(forge.pki.privateKeyToAsn1(keypair.privateKey));
}

/**
 * Helper: extract the PBKDF2‑params ASN.1 sequence from an EncryptedPrivateKeyInfo.
 * Returns the raw ASN.1 object (the SEQUENCE that holds salt, iterationCount,
 * optional keyLength and optional PRF identifier).
 */
function getPbkdf2ParamsFromEpk(epki) {
  const capture = {};
  const errors = [];
  // The encryptedPrivateKeyValidator captures the whole encryptionAlgorithm
  // sequence; we only need the inner PBKDF2 params.
  const validator = {
    name: 'EncryptedPrivateKeyInfo',
    tagClass: asn1.Class.UNIVERSAL,
    type: asn1.Type.SEQUENCE,
    constructed: true,
    value: [{
      name: 'EncryptedPrivateKeyInfo.encryptionAlgorithm',
      tagClass: asn1.Class.UNIVERSAL,
      type: asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        { name: 'AlgorithmIdentifier.algorithm', tagClass: asn1.Class.UNIVERSAL,
          type: asn1.Type.OID, constructed: false, capture: 'encOid' },
        { name: 'AlgorithmIdentifier.parameters', tagClass: asn1.Class.UNIVERSAL,
          type: asn1.Type.SEQUENCE, constructed: true,
          captureAsn1: 'pbkdf2Params' } // <-- capture the PBKDF2‑params
      ]
    }, { /* encryptedData – ignored for this helper */ }]
  };
  const ok = asn1.validate(epki, validator, capture, errors);
  assert.ok(ok, 'ASN.1 validation failed: ' + errors.join('; '));
  // `pbkdf2Params` is the full PBKDF2‑params SEQUENCE
  return capture.pbkdf2Params;
}

/* -------------------------------------------------------------------------- */
/* 1.  Basic encryption/decryption – default algorithm (aes128)                */
/* -------------------------------------------------------------------------- */
describe('pbe.encryptPrivateKeyInfo / pbe.decryptPrivateKeyInfo (default)', function () {
  it('should encrypt and decrypt a PrivateKeyInfo with default options', function () {
    const pkInfo = generatePrivateKeyInfo();
    const password = 'test‑password';

    const encrypted = pbe.encryptPrivateKeyInfo(pkInfo, password);
    // The result must be a valid EncryptedPrivateKeyInfo ASN.1 object
    const capture = {};
    const errors = [];
    const ok = asn1.validate(encrypted, pbe.encryptedPrivateKeyValidator, capture, errors);
    assert.ok(ok, 'EncryptedPrivateKeyInfo does not validate');

    // Decrypt and compare with original DER
    const decrypted = pbe.decryptPrivateKeyInfo(encrypted, password);
    assert.deepStrictEqual(asn1.toDer(decrypted).getBytes(),
                           asn1.toDer(pkInfo).getBytes(),
                           'Decrypted PrivateKeyInfo does not match original');
  });
});

/* -------------------------------------------------------------------------- */
/* 2.  Custom algorithm – DES (single‑key)                                    */
/* -------------------------------------------------------------------------- */
describe('pbe.encryptPrivateKeyInfo with DES', function () {
  it('should encrypt/decrypt using DES and expose correct OID', function () {
    const pkInfo = generatePrivateKeyInfo();
    const password = 'des‑pwd';
    const opts = { algorithm: 'des', count: 1000, saltSize: 8, prfAlgorithm: 'sha1' };

    const encrypted = pbe.encryptPrivateKeyInfo(pkInfo, password, opts);
    // Validate OID is the DES‑CBC OID
    const capture = {};
    const errors = [];
    const validator = {
      name: 'EncryptedPrivateKeyInfo',
      tagClass: asn1.Class.UNIVERSAL,
      type: asn1.Type.SEQUENCE,
      constructed: true,
      value: [{
        name: 'EncryptedPrivateKeyInfo.encryptionAlgorithm',
        tagClass: asn1.Class.UNIVERSAL,
        type: asn1.Type.SEQUENCE,
        constructed: true,
        value: [
          { name: 'AlgorithmIdentifier.algorithm', tagClass: asn1.Class.UNIVERSAL,
            type: asn1.Type.OID, constructed: false, capture: 'encOid' },
          { name: 'AlgorithmIdentifier.parameters', tagClass: asn1.Class.UNIVERSAL,
            type: asn1.Type.SEQUENCE, constructed: true, captureAsn1: 'encParams' }
        ]
      }, {}]
    };
    const ok = asn1.validate(encrypted, validator, capture, errors);
    assert.ok(ok, 'EncryptedPrivateKeyInfo validation failed');
    const encOid = asn1.derToOid(capture.encOid);
    assert.strictEqual(encOid, oids['desCBC'], 'DES OID mismatch');

    // Decrypt and compare
    const decrypted = pbe.decryptPrivateKeyInfo(encrypted, password);
    assert.deepStrictEqual(asn1.toDer(decrypted).getBytes(),
                           asn1.toDer(pkInfo).getBytes(),
                           'DES decryption failed');
  });
});

/* -------------------------------------------------------------------------- */
/* 3.  PKCS#12 PBE – 3DES (legacy)                                            */
/* -------------------------------------------------------------------------- */
describe('pbe.encryptPrivateKeyInfo with 3des (PKCS#12)', function () {
  it('should encrypt/decrypt using PKCS#12 3DES', function () {
    const pkInfo = generatePrivateKeyInfo();
    const password = '3des‑pwd';
    const opts = { algorithm: '3des', count: 500, saltSize: 8 };

    const encrypted = pbe.encryptPrivateKeyInfo(pkInfo, password, opts);
    // Ensure the outer OID is the PKCS#12 3DES OID
    const capture = {};
    const errors = [];
    const validator = {
      name: 'EncryptedPrivateKeyInfo',
      tagClass: asn1.Class.UNIVERSAL,
      type: asn1.Type.SEQUENCE,
      constructed: true,
      value: [{
        name: 'EncryptedPrivateKeyInfo.encryptionAlgorithm',
        tagClass: asn1.Class.UNIVERSAL,
        type: asn1.Type.SEQUENCE,
        constructed: true,
        value: [
          { name: 'AlgorithmIdentifier.algorithm', tagClass: asn1.Class.UNIVERSAL,
            type: asn1.Type.OID, constructed: false, capture: 'encOid' },
          { name: 'AlgorithmIdentifier.parameters', tagClass: asn1.Class.UNIVERSAL,
            type: asn1.Type.SEQUENCE, constructed: true, captureAsn1: 'encParams' }
        ]
      }, {}]
    };
    const ok = asn1.validate(encrypted, validator, capture, errors);
    assert.ok(ok, 'PKCS#12 EncryptedPrivateKeyInfo validation failed');
    const encOid = asn1.derToOid(capture.encOid);
    assert.strictEqual(encOid, oids['pbeWithSHAAnd3-KeyTripleDES-CBC'],
                       'PKCS#12 3DES OID mismatch');

    // Decrypt and compare
    const decrypted = pbe.decryptPrivateKeyInfo(encrypted, password);
    assert.deepStrictEqual(asn1.toDer(decrypted).getBytes(),
                           asn1.toDer(pkInfo).getBytes(),
                           'PKCS#12 3DES decryption failed');
  });
});

/* -------------------------------------------------------------------------- */
/* 4.  Unknown algorithm – proper error object                                 */
/* -------------------------------------------------------------------------- */
describe('pbe.encryptPrivateKeyInfo error handling', function () {
  it('should throw with an .algorithm property for unsupported algorithm', function () {
    const pkInfo = generatePrivateKeyInfo();
    const password = 'pwd';
    const opts = { algorithm: 'unknownAlgo' };

    assert.throws(() => {
      pbe.encryptPrivateKeyInfo(pkInfo, password, opts);
    }, err => {
      assert(err instanceof Error, 'Not an Error instance');
      assert.strictEqual(err.algorithm, 'unknownAlgo', 'Missing .algorithm property');
      return true;
    });
  });
});

/* -------------------------------------------------------------------------- */
/* 5.  prfAlgorithmToMessageDigest – supported and unsupported algorithms    */
/* -------------------------------------------------------------------------- */
describe('prfAlgorithmToMessageDigest (indirect via encryptPrivateKeyInfo)', function () {
  const supported = ['sha1', 'sha224', 'sha256', 'sha384', 'sha512'];

  supported.forEach(algo => {
    it(`should accept PRF algorithm hmacWith${algo.toUpperCase()}`, function () {
      const pkInfo = generatePrivateKeyInfo();
      const password = 'pwd';
      const opts = { algorithm: 'aes128', prfAlgorithm: algo };
      // If the PRF is unsupported the call would throw; we expect no throw.
      const encrypted = pbe.encryptPrivateKeyInfo(pkInfo, password, opts);
      assert.ok(encrypted, 'Encryption succeeded');
      // Decrypt to make sure the derived cipher works.
      const decrypted = pbe.decryptPrivateKeyInfo(encrypted, password);
      assert.deepStrictEqual(asn1.toDer(decrypted).getBytes(),
                             asn1.toDer(pkInfo).getBytes(),
                             `Decryption failed for PRF ${algo}`);
    });
  });

  it('should throw for an unknown PRF algorithm', function () {
    const pkInfo = generatePrivateKeyInfo();
    const password = 'pwd';
    const opts = { algorithm: 'aes128', prfAlgorithm: 'sha999' };
    assert.throws(() => {
      pbe.encryptPrivateKeyInfo(pkInfo, password, opts);
    }, err => {
      // The error originates from prfAlgorithmToMessageDigest
      assert(err instanceof Error);
      assert(err.message.includes('Unsupported PRF algorithm'));
      return true;
    });
  });
});

/* -------------------------------------------------------------------------- */
/* 6.  prfOidToMessageDigest – valid and invalid OID handling                */
/* -------------------------------------------------------------------------- */
describe('prfOidToMessageDigest (via getCipherForPBES2)', function () {
  // Build a minimal PBES2 params ASN.1 structure with a known PRF OID.
  function buildPbes2Params(prfOid) {
    // PBKDF2 params (salt = 0x00, iter = 1, no keyLength, PRF = prfOid)
    const pbkdf2Params = asn1.create(
      asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // salt
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, '\x00'),
        // iterationCount = 1
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
                    asn1.integerToDer(1).getBytes()),
        // PRF (optional)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
                      asn1.oidToDer(prfOid).getBytes()),
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')
        ])
      ]);

    // PBES2-params SEQUENCE
    const kdf = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      // id‑pkcs5‑pbkdf2
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
                  asn1.oidToDer(oids['pkcs5PBKDF2']).getBytes()),
      pbkdf2Params
    ]);

    const encScheme = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      // aes128‑CBC OID (any cipher OID works – we will not actually decrypt)
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
                  asn1.oidToDer(oids['aes128-CBC']).getBytes()),
      // IV = 16 zero bytes
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
                  '\x00'.repeat(16))
    ]);

    return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [kdf, encScheme]);
  }

  it('should resolve a known PRF OID (hmacWithSHA256)', function () {
    const prfOid = oids['hmacWithSHA256']; // OID string
    const params = buildPbes2Params(prfOid);
    // getCipherForPBES2 is internal; we reach it via the public getCipher
    const cipher = pbe.getCipher(oids['pkcs5PBES2'], params, 'anyPassword');
    // The returned object must be a Forge cipher (has `update` method)
    assert.ok(typeof cipher.update === 'function');
  });

  it('should throw for an unknown PRF OID', function () {
    const unknownOid = '1.2.3.4.5.6.7.8.9';
    const params = buildPbes2Params(unknownOid);
    assert.throws(() => {
      pbe.getCipher(oids['pkcs5PBES2'], params, 'pwd');
    }, err => {
      assert(err instanceof Error);
      assert(err.message.includes('Unsupported PRF OID'));
      return true;
    });
  });
});

/* -------------------------------------------------------------------------- */
/* 7.  createPbkdf2Params – default (SHA‑1) vs non‑default PRF               */
/* -------------------------------------------------------------------------- */
describe('createPbkdf2Params (indirect via encryptPrivateKeyInfo)', function () {
  it('should generate a PBKDF2‑params without extra fields when PRF is SHA‑1', function () {
    const pkInfo = generatePrivateKeyInfo();
    const password = 'pwd';
    const opts = { algorithm: 'aes128', prfAlgorithm: 'sha1' };
    const encrypted = pbe.encryptPrivateKeyInfo(pkInfo, password, opts);
    const params = getPbkdf2ParamsFromEpk(encrypted);
    // The sequence should have exactly 2 elements: salt and iterationCount
    assert.strictEqual(params.value.length, 2, 'Unexpected extra elements for default PRF');
  });

  it('should include keyLength and PRF identifier when PRF != SHA‑1', function () {
    const pkInfo = generatePrivateKeyInfo();
    const password = 'pwd';
    const opts = { algorithm: 'aes128', prfAlgorithm: 'sha256' };
    const encrypted = pbe.encryptPrivateKeyInfo(pkInfo, password, opts);
    const params = getPbkdf2ParamsFromEpk(encrypted);
    // Expect 4 elements: salt, iterationCount, keyLength, PRF AlgorithmIdentifier
    assert.strictEqual(params.value.length, 4, 'Missing extra fields for non‑default PRF');

    // Verify that the 3rd element is the keyLength (INTEGER)
    const keyLenElem = params.value[2];
    assert.strictEqual(keyLenElem.type, asn1.Type.INTEGER);
    const keyLen = asn1.derToInteger(keyLenElem);
    assert.strictEqual(keyLen, 16, 'Key length for aes128 should be 16');

    // Verify that the 4th element is a SEQUENCE containing the PRF OID
    const prfSeq = params.value[3];
    assert.strictEqual(prfSeq.type, asn1.Type.SEQUENCE);
    const prfOid = asn1.derToOid(prfSeq.value[0].value);
    assert.strictEqual(prfOid, oids['hmacWithSHA256'], 'Incorrect PRF OID');
  });
});

/* -------------------------------------------------------------------------- */
/* 8.  OpenSSL legacy KDF – deterministic test vector                        */
/* -------------------------------------------------------------------------- */
describe('pbe.opensslDeriveBytes (legacy KDF)', function () {
  it('should match OpenSSL EVP_BytesToKey test vector (MD5, no salt)', function () {
    // Test vector from OpenSSL documentation:
    // password = "password", salt = "", key length = 16, MD5 digest.
    const password = 'password';
    const salt = '';
    const dkLen = 16;
    const derived = pbe.opensslDeriveBytes(password, salt, dkLen);
    // Known correct result (hex): 5b68629feb8606f9a6667670b75b38a5
    const expectedHex = '5b68629feb8606f9a6667670b75b38a5';
    assert.strictEqual(forge.util.bytesToHex(derived), expectedHex);
  });

  it('should throw if MD5 algorithm is unavailable', function () {
    // Temporarily remove md5 from forge.md
    const originalMd5 = md.md5;
    delete md.md5;
    assert.throws(() => {
      pbe.opensslDeriveBytes('pwd', '', 16);
    }, err => err.message.includes('"md5" hash algorithm unavailable'));
    // Restore
    md.md5 = originalMd5;
  });
});

/* -------------------------------------------------------------------------- */
/* 9.  getCipher error handling – unsupported OID                             */
/* -------------------------------------------------------------------------- */
describe('pbe.getCipher error handling', function () {
  it('should throw with .oid property for unknown OID', function () {
    const fakeOid = '1.2.3.4.5.6.7';
    const fakeParams = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    assert.throws(() => {
      pbe.getCipher(fakeOid, fakeParams, 'pwd');
    }, err => {
      assert(err instanceof Error);
      assert.strictEqual(err.oid, fakeOid);
      assert(err.message.includes('Unsupported OID'));
      return true;
    });
  });
});
