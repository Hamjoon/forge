/**
 * Mocha test suite for the internal helpers of node‑forge’s pbe module.
 *
 * The pbe module is required via its file path because the public API
 * (forge.pbe) only exports a subset of functions.  The internal helpers
 * `hash`, `prfOidToMessageDigest`, `prfAlgorithmToMessageDigest` and
 * `createPbkdf2Params` are exercised indirectly through the exported
 * functions that use them.
 *
 * Run with:
 *   mocha pbe.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const pbe = require('node-forge/lib/pbe');   // exports forge.pbe
const asn1 = forge.asn1;
const oids = forge.pki.oids;

// ---------------------------------------------------------------------------
// Helper – generate a tiny RSA key (fast) and return its PrivateKeyInfo ASN.1
// ---------------------------------------------------------------------------
function tinyRsaPrivateKeyInfo() {
  // 512‑bit keys are sufficient for testing and are fast to generate.
  const keypair = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
  return forge.pki.privateKeyToAsn1(keypair.privateKey);
}

// ---------------------------------------------------------------------------
// 1. Exported functions and their signatures
// ---------------------------------------------------------------------------
/*
  pbe.generatePkcs12Key(password, salt, id, iter, n, md)
  pbe.getCipher(oid, params, password)
  pbe.getCipherForPBES2(oid, params, password)
  pbe.getCipherForPKCS12PBE(oid, params, password)
  pbe.opensslDeriveBytes(password, salt, dkLen, md)
*/

describe('pbe module – exported API', function () {
  it('generatePkcs12Key – basic deterministic output', function () {
    const password = 'secret';
    const salt = new forge.util.ByteBuffer('salty');
    const id = 1;               // key material
    const iter = 2;
    const n = 24;               // request 24 bytes
    const key1 = pbe.generatePkcs12Key(password, salt, id, iter, n);
    const key2 = pbe.generatePkcs12Key(password, salt, id, iter, n);
    // Same inputs → identical output
    assert.strictEqual(key1.getBytes(), key2.getBytes());
    // Length must be exactly n bytes
    assert.strictEqual(key1.length(), n);
  });

  it('generatePkcs12Key – null password (no password)', function () {
    const password = null;
    const salt = new forge.util.ByteBuffer('abc');
    const key = pbe.generatePkcs12Key(password, salt, 1, 1, 16);
    assert.strictEqual(key.length(), 16);
  });

  it('generatePkcs12Key – custom message digest (SHA‑256)', function () {
    const password = 'pwd';
    const salt = new forge.util.ByteBuffer('salt');
    const md = forge.md.sha256.create();   // custom digest
    const key = pbe.generatePkcs12Key(password, salt, 1, 1, 16, md);
    assert.strictEqual(key.length(), 16);
  });

  it('opensslDeriveBytes – default MD5 matches OpenSSL EVP_BytesToKey', function () {
    // OpenSSL test vector: password="password", salt="NaCl", dkLen=16
    const password = 'password';
    const salt = 'NaCl';
    const dkLen = 16;
    const derived = pbe.opensslDeriveBytes(password, salt, dkLen);
    // MD5("passwordNaCl") = 0x5f4dcc3b5aa765d61d8327deb882cf99
    const expected = forge.util.hexToBytes('5f4dcc3b5aa765d61d8327deb882cf99');
    assert.strictEqual(derived, expected);
  });

  it('opensslDeriveBytes – custom digest (SHA‑256) produces correct length', function () {
    const password = 'abc';
    const salt = 'def';
    const dkLen = 32;
    const md = forge.md.sha256.create();
    const derived = pbe.opensslDeriveBytes(password, salt, dkLen, md);
    assert.strictEqual(derived.length, dkLen);
  });

  it('encryptPrivateKeyInfo – uses PRF algorithm (sha256) and creates PBKDF2 params', function () {
    const pkInfo = tinyRsaPrivateKeyInfo();
    const password = 'test';
    const options = {
      algorithm: 'aes128',
      prfAlgorithm: 'sha256'   // forces use of prfAlgorithmToMessageDigest
    };
    const epki = forge.pki.encryptPrivateKeyInfo(pkInfo, password, options);

    // Validate that the resulting structure matches EncryptedPrivateKeyInfo
    const capture = {};
    const errors = [];
    const valid = asn1.validate(epki, encryptedPrivateKeyValidator, capture, errors);
    assert.ok(valid, 'EncryptedPrivateKeyInfo validation failed: ' + errors.join(', '));

    // The PRF OID should be present (not the default SHA‑1)
    assert.ok(capture.prfOid, 'PRF OID was not captured');
    // Verify that the captured PRF OID maps to the expected algorithm name
    const prfAlg = forge.pki.oids[asn1.derToOid(capture.prfOid)];
    assert.strictEqual(prfAlg, 'hmacWithSHA256');
  });

  it('encryptPrivateKeyInfo – unsupported algorithm throws with .algorithm', function () {
    const pkInfo = tinyRsaPrivateKeyInfo();
    const password = 'pw';
    const options = { algorithm: 'unknownAlgo' };
    assert.throws(
      () => forge.pki.encryptPrivateKeyInfo(pkInfo, password, options),
      err => err instanceof Error && err.algorithm === 'unknownAlgo'
    );
  });

  it('getCipher – unsupported OID throws with .oid', function () {
    const fakeOid = '1.2.3.4.5.6';
    const params = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    assert.throws(
      () => pbe.getCipher(fakeOid, params, 'pwd'),
      err => err instanceof Error && err.oid === fakeOid
    );
  });

  it('prfAlgorithmToMessageDigest – unsupported algorithm throws', function () {
    // The function is not exported, but it is exercised via encryptPrivateKeyInfo.
    // Pass an unknown PRF via the options to trigger the error path.
    const pkInfo = tinyRsaPrivateKeyInfo();
    const password = 'pw';
    const options = { algorithm: 'aes128', prfAlgorithm: 'sha999' };
    assert.throws(
      () => forge.pki.encryptPrivateKeyInfo(pkInfo, password, options),
      err => err instanceof Error && err.algorithm === 'hmacWithSHA999'
    );
  });
});
