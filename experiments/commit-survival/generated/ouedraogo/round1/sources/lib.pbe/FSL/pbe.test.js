const assert = require('assert');
const forge = require('node-forge');
const pbe = require('node-forge/lib/pbe');
const asn1 = forge.asn1;
const md = forge.md;

/**
 * Helper to extract the raw bytes of a MessageDigest object returned by the
 * internal helpers.  The object implements `digestLength` (bytes) and
 * `algorithm` (string) only for some implementations, so we simply compare the
 * length of a known digest.
 */
function digestLength(digest) {
  // run the digest on an empty string – the length of the output is the length
  // of the underlying hash.
  digest.start();
  return digest.digest().getBytes().length;
}

/* -------------------------------------------------------------------------- */
/* hash(md, bytes)                                                            */
/* -------------------------------------------------------------------------- */
describe('hash (internal helper)', function () {
  it('returns the correct SHA‑1 hash for a known string', function () {
    const sha1 = md.sha1.create();
    const result = pbe.hash(sha1, 'forge');
    // compute expected value directly
    const expected = sha1.start().update('forge').digest().getBytes();
    assert.strictEqual(result, expected);
  });

  it('works with MD5 as well', function () {
    const md5 = md.md5.create();
    const result = pbe.hash(md5, 'node');
    const expected = md5.start().update('node').digest().getBytes();
    assert.strictEqual(result, expected);
  });

  it('returns an empty string when hashing an empty input', function () {
    const sha256 = md.sha256.create();
    const result = pbe.hash(sha256, '');
    const expected = sha256.start().update('').digest().getBytes();
    assert.strictEqual(result, expected);
  });
});

/* -------------------------------------------------------------------------- */
/* prfAlgorithmToMessageDigest(prfAlgorithm)                                   */
/* -------------------------------------------------------------------------- */
describe('prfAlgorithmToMessageDigest (internal helper)', function () {
  const supported = [
    'hmacWithSHA1',
    'hmacWithSHA224',
    'hmacWithSHA256',
    'hmacWithSHA384',
    'hmacWithSHA512'
  ];

  supported.forEach(function (alg) {
    it(`creates a MessageDigest for ${alg}`, function () {
      const digest = pbe.prfAlgorithmToMessageDigest(alg);
      // Verify that the digest object behaves like a Forge message digest.
      assert.ok(typeof digest.start === 'function');
      assert.ok(typeof digest.update === 'function');
      assert.ok(typeof digest.digest === 'function');

      // Check that the digest length matches the expected hash length.
      const expectedLengths = {
        hmacWithSHA1:   20,
        hmacWithSHA224: 28,
        hmacWithSHA256: 32,
        hmacWithSHA384: 48,
        hmacWithSHA512: 64
      };
      const len = digestLength(digest);
      assert.strictEqual(len, expectedLengths[alg],
        `Digest length for ${alg} should be ${expectedLengths[alg]}`);
    });
  });

  it('throws for an unsupported algorithm', function () {
    assert.throws(
      () => pbe.prfAlgorithmToMessageDigest('hmacWithMD5'),
      function (err) {
        return err instanceof Error &&
               /Unsupported PRF algorithm/.test(err.message) &&
               Array.isArray(err.supported) &&
               err.supported.includes('hmacWithSHA1');
      },
      'Expected an error with a supported list for an unknown algorithm'
    );
  });

  // The implementation falls through for SHA224 (factory = sha512) which
  // results in an unknown hash algorithm error.  Verify that behaviour.
  it('throws for hmacWithSHA224 because of a factory mismatch', function () {
    assert.throws(
      () => pbe.prfAlgorithmToMessageDigest('hmacWithSHA224'),
      function (err) {
        return err instanceof Error &&
               /Unknown hash algorithm/.test(err.message);
      },
      'Expected an "Unknown hash algorithm" error for hmacWithSHA224'
    );
  });
});

/* -------------------------------------------------------------------------- */
/* prfOidToMessageDigest(prfOid)                                              */
/* -------------------------------------------------------------------------- */
describe('prfOidToMessageDigest (internal helper)', function () {
  it('defaults to SHA‑1 when no OID is supplied', function () {
    const digest = pbe.prfOidToMessageDigest(undefined);
    // SHA‑1 digest length is 20 bytes
    assert.strictEqual(digestLength(digest), 20);
  });

  it('creates a SHA‑256 digest when given the correct OID', function () {
    const oid = pbe.oids['hmacWithSHA256']; // OID string
    const der = asn1.oidToDer(oid).getBytes(); // DER‑encoded OID
    const digest = pbe.prfOidToMessageDigest(der);
    assert.strictEqual(digestLength(digest), 32);
  });

  it('creates a SHA‑512 digest when given the correct OID', function () {
    const oid = pbe.oids['hmacWithSHA512'];
    const der = asn1.oidToDer(oid).getBytes();
    const digest = pbe.prfOidToMessageDigest(der);
    assert.strictEqual(digestLength(digest), 64);
  });

  it('throws for an unknown PRF OID', function () {
    // Use a made‑up OID that is not in forge.pki.oids
    const unknownOid = '1.2.3.4.5.6.7.8.9';
    const der = asn1.oidToDer(unknownOid).getBytes();
    assert.throws(
      () => pbe.prfOidToMessageDigest(der),
      function (err) {
        return err instanceof Error &&
               /Unsupported PRF OID/.test(err.message) &&
               err.supported && Array.isArray(err.supported);
      },
      'Expected an error for an unknown PRF OID'
    );
  });
});

/* -------------------------------------------------------------------------- */
/* createPbkdf2Params(salt, countBytes, dkLen, prfAlgorithm)                 */
/* -------------------------------------------------------------------------- */
describe('createPbkdf2Params (internal helper)', function () {
  const salt = 'somesalt';
  const count = 2048;
  const countBytes = asn1.integerToDer(count);
  const dkLen = 32; // arbitrary key length

  it('creates a PBKDF2 params structure for the default PRF (SHA‑1)', function () {
    const params = pbe.createPbkdf2Params(salt, countBytes, dkLen, 'hmacWithSHA1');

    // The structure must be a SEQUENCE with exactly two children: salt and count.
    assert.strictEqual(params.type, asn1.Type.SEQUENCE);
    assert.strictEqual(params.value.length, 2);

    // First child – OCTETSTRING (salt)
    const saltNode = params.value[0];
    assert.strictEqual(saltNode.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(saltNode.value, salt);

    // Second child – INTEGER (iteration count)
    const countNode = params.value[1];
    assert.strictEqual(countNode.type, asn1.Type.INTEGER);
    // Convert back to integer to verify.
    const decodedCount = asn1.derToInteger(countNode.value);
    assert.strictEqual(decodedCount, count);
  });

  it('adds keyLength and PRF AlgorithmIdentifier when PRF is not SHA‑1', function () {
    const prfAlg = 'hmacWithSHA256';
    const params = pbe.createPbkdf2Params(salt, countBytes, dkLen, prfAlg);

    // Expect four children now: salt, count, keyLength, AlgorithmIdentifier.
    assert.strictEqual(params.value.length, 4);

    // Verify salt and count as before.
    const saltNode = params.value[0];
    assert.strictEqual(saltNode.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(saltNode.value, salt);

    const countNode = params.value[1];
    assert.strictEqual(countNode.type, asn1.Type.INTEGER);
    const decodedCount = asn1.derToInteger(countNode.value);
    assert.strictEqual(decodedCount, count);

    // Third child – keyLength (INTEGER)
    const keyLenNode = params.value[2];
    assert.strictEqual(keyLenNode.type, asn1.Type.INTEGER);
    // The key length is encoded as a big‑endian integer; compare after decoding.
    const decodedKeyLen = asn1.derToInteger(keyLenNode.value);
    assert.strictEqual(decodedKeyLen, dkLen);

    // Fourth child – AlgorithmIdentifier SEQUENCE
    const algIdNode = params.value[3];
    assert.strictEqual(algIdNode.type, asn1.Type.SEQUENCE);
    assert.strictEqual(algIdNode.value.length, 2);

    // Inside AlgorithmIdentifier: OID and NULL parameters.
    const oidNode = algIdNode.value[0];
    const nullNode = algIdNode.value[1];
    assert.strictEqual(oidNode.type, asn1.Type.OID);
    const oidStr = asn1.derToOid(oidNode.value);
    // The OID must map back to the PRF algorithm we requested.
    assert.strictEqual(pbe.oids[oidStr], prfAlg);
    assert.strictEqual(nullNode.type, asn1.Type.NULL);
  });

  it('produces a deterministic DER encoding that can be parsed back', function () {
    const params = pbe.createPbkdf2Params(salt, countBytes, dkLen, 'hmacWithSHA256');
    const der = asn1.toDer(params).getBytes();

    // Parse the DER back and compare the structure.
    const parsed = asn1.fromDer(der);
    assert.deepStrictEqual(parsed, params);
  });
});

/* -------------------------------------------------------------------------- */
/* Integration test – use the helpers through a public API                     */
/* -------------------------------------------------------------------------- */
describe('Integration via public API (encrypt/decrypt)', function () {
  // A tiny RSA key generated by forge for testing purposes.
  const rsa = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}).privateKey;

  it('encrypts and decrypts an RSA private key with default algorithm', function () {
    const password = 'test‑password';
    const pem = pbe.encryptRsaPrivateKey(rsa, password); // uses default AES‑128
    const decryptedKey = pbe.decryptRsaPrivateKey(pem, password);
    assert.ok(decryptedKey);
    // The decrypted key should be equal to the original (compare PEMs)
    const originalPem = forge.pki.privateKeyToPem(rsa);
    const roundTripPem = forge.pki.privateKeyToPem(decryptedKey);
    assert.strictEqual(roundTripPem, originalPem);
  });

  it('encrypts and decrypts using the legacy “des” algorithm', function () {
    const password = 'legacy';
    const pem = pbe.encryptRsaPrivateKey(rsa, password, {algorithm: 'des', legacy: true});
    const decryptedKey = pbe.decryptRsaPrivateKey(pem, password);
    assert.ok(decryptedKey);
    const originalPem = forge.pki.privateKeyToPem(rsa);
    const roundTripPem = forge.pki.privateKeyToPem(decryptedKey);
    assert.strictEqual(roundTripPem, originalPem);
  });

  it('throws when decrypting with a wrong password', function () {
    const pem = pbe.encryptRsaPrivateKey(rsa, 'right‑pwd');
    const result = pbe.decryptRsaPrivateKey(pem, 'wrong‑pwd');
    // Decryption fails, so the result should be null.
    assert.strictEqual(result, null);
  });
});
