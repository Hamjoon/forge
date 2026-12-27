/**
 * Mocha test suite for internal PBE helpers of node‑forge.
 *
 * The functions under test are **not** part of the public API, but they are
 * reachable through the exported `pki.pbe` object (require('node-forge/lib/pbe')).
 *
 * Tested functions:
 *   - prfAlgorithmToMessageDigest
 *   - prfOidToMessageDigest
 *   - createPbkdf2Params
 *   - opensslDeriveBytes  (indirectly tests the internal `hash` helper)
 *
 * The tests cover:
 *   • normal usage (happy path)
 *   • edge‑case inputs
 *   • proper error handling for unsupported algorithms/OIDs
 *
 * Run with:
 *   mocha pbe.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const pbe   = require('node-forge/lib/pbe');   // exports pki.pbe
const asn1  = forge.asn1;

// ---------------------------------------------------------------------------
// Helper: convert a Forge MessageDigest object to its digest length in bytes
function digestLength(md) {
  // digest the empty string – the length of the result equals the algorithm length
  const out = md.start().digest().getBytes();
  return out.length;
}

// ---------------------------------------------------------------------------
// 1. prfAlgorithmToMessageDigest
describe('prfAlgorithmToMessageDigest', function () {

  it('should return a SHA‑256 HMAC digest for "hmacWithSHA256"', function () {
    const md = pbe.prfAlgorithmToMessageDigest('hmacWithSHA256');
    assert.strictEqual(digestLength(md), 32, 'SHA‑256 digest length should be 32 bytes');
  });

  it('should return a SHA‑1 HMAC digest for "hmacWithSHA1"', function () {
    const md = pbe.prfAlgorithmToMessageDigest('hmacWithSHA1');
    assert.strictEqual(digestLength(md), 20, 'SHA‑1 digest length should be 20 bytes');
  });

  it('should treat "hmacWithSHA224" as SHA‑224 (fallback to sha512 factory)', function () {
    const md = pbe.prfAlgorithmToMessageDigest('hmacWithSHA224');
    assert.strictEqual(digestLength(md), 28, 'SHA‑224 digest length should be 28 bytes');
  });

  it('should throw a descriptive error for an unsupported algorithm', function () {
    assert.throws(
      () => pbe.prfAlgorithmToMessageDigest('hmacWithMD5'),
      err => {
        assert(err instanceof Error);
        assert(/Unsupported PRF algorithm/.test(err.message));
        assert(Array.isArray(err.supported));
        return true;
      }
    );
  });
});

// ---------------------------------------------------------------------------
// 2. prfOidToMessageDigest
describe('prfOidToMessageDigest', function () {

  // Helper to obtain DER encoded OID for a given PRF algorithm name
  function derOidFor(prfName) {
    const oid = forge.pki.oids[prfName];
    return asn1.oidToDer(oid).getBytes();
  }

  it('should resolve the SHA‑1 PRF OID to a SHA‑1 HMAC digest', function () {
    const derOid = derOidFor('hmacWithSHA1');
    const md = pbe.prfOidToMessageDigest(derOid);
    assert.strictEqual(digestLength(md), 20);
  });

  it('should resolve the SHA‑256 PRF OID to a SHA‑256 HMAC digest', function () {
    const derOid = derOidFor('hmacWithSHA256');
    const md = pbe.prfOidToMessageDigest(derOid);
    assert.strictEqual(digestLength(md), 32);
  });

  it('should default to SHA‑1 when the OID is undefined (null)', function () {
    const md = pbe.prfOidToMessageDigest(undefined);
    assert.strictEqual(digestLength(md), 20);
  });

  it('should throw a descriptive error for an unknown OID', function () {
    // Use a made‑up OID that is not in forge.pki.oids
    const unknownDerOid = asn1.oidToDer('1.2.3.4.5.6.7').getBytes();
    assert.throws(
      () => pbe.prfOidToMessageDigest(unknownDerOid),
      err => {
        assert(err instanceof Error);
        assert(/Unsupported PRF OID/.test(err.message));
        assert(Array.isArray(err.supported));
        return true;
      }
    );
  });
});

// ---------------------------------------------------------------------------
// 3. createPbkdf2Params
describe('createPbkdf2Params', function () {

  const salt = 'saltsalt';                     // 8‑byte salt
  const countBytes = asn1.integerToDer(2048);  // iteration count
  const dkLen = 16;                            // key length in bytes

  it('should create a minimal PBKDF2 params structure for default PRF (SHA‑1)', function () {
    const params = pbe.createPbkdf2Params(salt, countBytes, dkLen, 'hmacWithSHA1');
    // Minimal structure: [salt OCTETSTRING, iteration INTEGER]
    assert.strictEqual(params.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(params.type, asn1.Type.SEQUENCE);
    assert.strictEqual(params.value.length, 2);
    // Verify the first element is the exact salt bytes
    assert.strictEqual(params.value[0].type, asn1.Type.OCTETSTRING);
    assert.strictEqual(params.value[0].value, salt);
    // Verify iteration count matches what we passed
    const itCount = asn1.derToInteger(params.value[1].value);
    assert.strictEqual(itCount, 2048);
  });

  it('should include keyLength and PRF AlgorithmIdentifier when PRF != SHA‑1', function () {
    const params = pbe.createPbkdf2Params(salt, countBytes, dkLen, 'hmacWithSHA256');
    // Expected layout: salt, iteration, keyLength, prf AlgorithmIdentifier
    assert.strictEqual(params.value.length, 4);

    // 3rd element: keyLength (INTEGER)
    const keyLenNode = params.value[2];
    assert.strictEqual(keyLenNode.type, asn1.Type.INTEGER);
    const keyLen = asn1.derToInteger(keyLenNode.value);
    assert.strictEqual(keyLen, dkLen);

    // 4th element: PRF AlgorithmIdentifier SEQUENCE
    const prfAlgId = params.value[3];
    assert.strictEqual(prfAlgId.type, asn1.Type.SEQUENCE);
    assert.strictEqual(prfAlgId.value.length, 2);
    // OID inside PRF AlgorithmIdentifier should match hmacWithSHA256 OID
    const prfOidNode = prfAlgId.value[0];
    const expectedOid = forge.pki.oids['hmacWithSHA256'];
    const actualOid   = asn1.derToOid(prfOidNode.value);
    assert.strictEqual(actualOid, expectedOid);
  });
});

// ---------------------------------------------------------------------------
// 4. opensslDeriveBytes (indirect test of internal `hash` helper)
describe('opensslDeriveBytes (hash helper)', function () {

  it('should derive the correct number of bytes using the default MD5', function () {
    const password = 'secret';
    const salt = '12345678';
    const dkLen = 24; // request 24 bytes
    const derived = pbe.opensslDeriveBytes(password, salt, dkLen);
    assert.strictEqual(derived.length, dkLen);
  });

  it('should work when a custom MD (SHA‑256) is supplied', function () {
    const password = 'pw';
    const salt = 'salt';
    const dkLen = 32;
    const md = forge.md.sha256.create();
    const derived = pbe.opensslDeriveBytes(password, salt, dkLen, md);
    assert.strictEqual(derived.length, dkLen);
  });

  it('should throw when the requested digest algorithm is unavailable', function () {
    // Simulate missing md5 by temporarily deleting it from forge.md
    const originalMd5 = forge.md.md5;
    delete forge.md.md5;
    assert.throws(
      () => pbe.opensslDeriveBytes('a', 'b', 16),
      err => /"md5" hash algorithm unavailable/.test(err.message)
    );
    // Restore md5
    forge.md.md5 = originalMd5;
  });
});

// ---------------------------------------------------------------------------
// 5. Integration sanity check – encrypt/decrypt a tiny RSA key using the
//    internal helpers (ensures the helpers work together in a realistic flow)
describe('Integration sanity check (encrypt/decrypt RSA private key)', function () {
  // Use a very small RSA key for speed
  const rsaKey = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}).privateKey;
  const password = 'testPassword';

  it('should encrypt and then decrypt correctly using AES‑128', function () {
    const pem = pbe.encryptRsaPrivateKey(rsaKey, password, {algorithm: 'aes128'});
    // Decrypt back
    const decryptedKey = pbe.decryptRsaPrivateKey(pem, password);
    // Compare PEM representations (they should be identical)
    const originalPem = pbe.encryptedPrivateKeyToPem(
      pbe.encryptPrivateKeyInfo(pbe.privateKeyToAsn1(rsaKey), password, {algorithm: 'aes128'})
    );
    // The decrypted key should be functionally equal – compare modulus and exponent
    assert.strictEqual(decryptedKey.n.toString(16), rsaKey.n.toString(16));
    assert.strictEqual(decryptedKey.e.toString(16), rsaKey.e.toString(16));
  });

  it('should reject an unknown encryption algorithm with a proper error', function () {
    assert.throws(
      () => pbe.encryptRsaPrivateKey(rsaKey, password, {algorithm: 'unknownAlgo'}),
      err => {
        assert(err instanceof Error);
        assert(/unsupported/.test(err.message));
        assert.strictEqual(err.algorithm, 'unknownAlgo');
        return true;
      }
    );
  });
});
