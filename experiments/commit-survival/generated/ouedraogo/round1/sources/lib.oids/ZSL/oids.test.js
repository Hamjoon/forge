/**
 * Mocha tests for the `node-forge/lib/oids` module.
 *
 * The module populates a plain object with OID ↔ name mappings using two
 * internal helper functions:
 *   - `_IN(id, name)` creates a bidirectional mapping (id → name and name → id)
 *   - `_I_(id, name)` creates a unidirectional mapping (id → name only)
 *
 * The helpers are not exported, so the tests verify the resulting
 * `oids` object directly.
 */

const assert = require('assert');
const oids = require('node-forge/lib/oids');

describe('node-forge oids module', function () {
  /*** Basic sanity checks ***/
  it('should export a non‑null object', function () {
    assert.strictEqual(typeof oids, 'object');
    assert.notStrictEqual(oids, null);
  });

  /*** Helper data – all mappings defined in the source ***/

  // Bidirectional mappings created via _IN()
  const bidirectional = [
    // algorithm OIDs
    ['1.2.840.113549.1.1.1', 'rsaEncryption'],
    ['1.2.840.113549.1.1.4', 'md5WithRSAEncryption'],
    ['1.2.840.113549.1.1.5', 'sha1WithRSAEncryption'],
    ['1.2.840.113549.1.1.7', 'RSAES-OAEP'],
    ['1.2.840.113549.1.1.8', 'mgf1'],
    ['1.2.840.113549.1.1.9', 'pSpecified'],
    ['1.2.840.113549.1.1.10', 'RSASSA-PSS'],
    ['1.2.840.113549.1.1.11', 'sha256WithRSAEncryption'],
    ['1.2.840.113549.1.1.12', 'sha384WithRSAEncryption'],
    ['1.2.840.113549.1.1.13', 'sha512WithRSAEncryption'],
    ['1.3.101.112', 'EdDSA25519'],

    // DSA
    ['1.2.840.10040.4.3', 'dsa-with-sha1'],

    // Symmetric primitives
    ['1.3.14.3.2.7', 'desCBC'],
    ['1.3.14.3.2.26', 'sha1'],
    ['1.3.14.3.2.29', 'sha1WithRSASignature'],
    ['2.16.840.1.101.3.4.2.1', 'sha256'],
    ['2.16.840.1.101.3.4.2.2', 'sha384'],
    ['2.16.840.1.101.3.4.2.3', 'sha512'],
    ['2.16.840.1.101.3.4.2.4', 'sha224'],
    ['2.16.840.1.101.3.4.2.5', 'sha512-224'],
    ['2.16.840.1.101.3.4.2.6', 'sha512-256'],
    ['1.2.840.113549.2.2', 'md2'],
    ['1.2.840.113549.2.5', 'md5'],

    // PKCS#7 content types
    ['1.2.840.113549.1.7.1', 'data'],
    ['1.2.840.113549.1.7.2', 'signedData'],
    ['1.2.840.113549.1.7.3', 'envelopedData'],
    ['1.2.840.113549.1.7.4', 'signedAndEnvelopedData'],
    ['1.2.840.113549.1.7.5', 'digestedData'],
    ['1.2.840.113549.1.7.6', 'encryptedData'],

    // PKCS#9 attributes
    ['1.2.840.113549.1.9.1', 'emailAddress'],
    ['1.2.840.113549.1.9.2', 'unstructuredName'],
    ['1.2.840.113549.1.9.3', 'contentType'],
    ['1.2.840.113549.1.9.4', 'messageDigest'],
    ['1.2.840.113549.1.9.5', 'signingTime'],
    ['1.2.840.113549.1.9.6', 'counterSignature'],
    ['1.2.840.113549.1.9.7', 'challengePassword'],
    ['1.2.840.113549.1.9.8', 'unstructuredAddress'],
    ['1.2.840.113549.1.9.14', 'extensionRequest'],
    ['1.2.840.113549.1.9.20', 'friendlyName'],
    ['1.2.840.113549.1.9.21', 'localKeyId'],
    ['1.2.840.113549.1.9.22.1', 'x509Certificate'],

    // PKCS#12 safe bags
    ['1.2.840.113549.1.12.10.1.1', 'keyBag'],
    ['1.2.840.113549.1.12.10.1.2', 'pkcs8ShroudedKeyBag'],
    ['1.2.840.113549.1.12.10.1.3', 'certBag'],
    ['1.2.840.113549.1.12.10.1.4', 'crlBag'],
    ['1.2.840.113549.1.12.10.1.5', 'secretBag'],
    ['1.2.840.113549.1.12.10.1.6', 'safeContentsBag'],

    // Password‑based encryption for PKCS#12
    ['1.2.840.113549.1.5.13', 'pkcs5PBES2'],
    ['1.2.840.113549.1.5.12', 'pkcs5PBKDF2'],

    // Legacy PKCS#12 PBE algorithms
    ['1.2.840.113549.1.12.1.1', 'pbeWithSHAAnd128BitRC4'],
    ['1.2.840.113549.1.12.1.2', 'pbeWithSHAAnd40BitRC4'],
    ['1.2.840.113549.1.12.1.3', 'pbeWithSHAAnd3-KeyTripleDES-CBC'],
    ['1.2.840.113549.1.12.1.4', 'pbeWithSHAAnd2-KeyTripleDES-CBC'],
    ['1.2.840.113549.1.12.1.5', 'pbeWithSHAAnd128BitRC2-CBC'],
    ['1.2.840.113549.1.12.1.6', 'pbewithSHAAnd40BitRC2-CBC'],

    // HMAC OIDs
    ['1.2.840.113549.2.7', 'hmacWithSHA1'],
    ['1.2.840.113549.2.8', 'hmacWithSHA224'],
    ['1.2.840.113549.2.9', 'hmacWithSHA256'],
    ['1.2.840.113549.2.10', 'hmacWithSHA384'],
    ['1.2.840.113549.2.11', 'hmacWithSHA512'],

    // Symmetric key algorithm OIDs
    ['1.2.840.113549.3.7', 'des-EDE3-CBC'],
    ['2.16.840.1.101.3.4.1.2', 'aes128-CBC'],
    ['2.16.840.1.101.3.4.1.22', 'aes192-CBC'],
    ['2.16.840.1.101.3.4.1.42', 'aes256-CBC'],

    // Certificate subject/issuer attributes
    ['2.5.4.3', 'commonName'],
    ['2.5.4.4', 'surname'],
    ['2.5.4.5', 'serialNumber'],
    ['2.5.4.6', 'countryName'],
    ['2.5.4.7', 'localityName'],
    ['2.5.4.8', 'stateOrProvinceName'],
    ['2.5.4.9', 'streetAddress'],
    ['2.5.4.10', 'organizationName'],
    ['2.5.4.11', 'organizationalUnitName'],
    ['2.5.4.12', 'title'],
    ['2.5.4.13', 'description'],
    ['2.5.4.15', 'businessCategory'],
    ['2.5.4.17', 'postalCode'],
    ['2.5.4.42', 'givenName'],
    ['1.3.6.1.4.1.311.60.2.1.2', 'jurisdictionOfIncorporationStateOrProvinceName'],
    ['1.3.6.1.4.1.311.60.2.1.3', 'jurisdictionOfIncorporationCountryName'],

    // Netscape extensions
    ['2.16.840.1.113730.1.1', 'nsCertType'],
    ['2.16.840.1.113730.1.13', 'nsComment'],

    // X.509 extensions (bidirectional)
    ['2.5.29.14', 'subjectKeyIdentifier'],
    ['2.5.29.15', 'keyUsage'],
    ['2.5.29.17', 'subjectAltName'],
    ['2.5.29.18', 'issuerAltName'],
    ['2.5.29.19', 'basicConstraints'],
    ['2.5.29.30', 'nameConstraints'],
    ['2.5.29.31', 'cRLDistributionPoints'],
    ['2.5.29.32', 'certificatePolicies'],
    ['2.5.29.35', 'authorityKeyIdentifier'],
    ['2.5.29.36', 'policyConstraints'],
    ['2.5.29.37', 'extKeyUsage'],
    ['2.5.29.46', 'freshestCRL'],
    ['2.5.29.54', 'inhibitAnyPolicy'],

    // extKeyUsage purposes
    ['1.3.6.1.4.1.11129.2.4.2', 'timestampList'],
    ['1.3.6.1.5.5.7.1.1', 'authorityInfoAccess'],
    ['1.3.6.1.5.5.7.3.1', 'serverAuth'],
    ['1.3.6.1.5.5.7.3.2', 'clientAuth'],
    ['1.3.6.1.5.5.7.3.3', 'codeSigning'],
    ['1.3.6.1.5.5.7.3.4', 'emailProtection'],
    ['1.3.6.1.5.5.7.3.8', 'timeStamping']
  ];

  // Unidirectional mappings created via _I_()
  const unidirectional = [
    ['2.5.29.1', 'authorityKeyIdentifier'],
    ['2.5.29.2', 'keyAttributes'],
    ['2.5.29.3', 'certificatePolicies'],
    ['2.5.29.4', 'keyUsageRestriction'],
    ['2.5.29.5', 'policyMapping'],
    ['2.5.29.6', 'subtreesConstraint'],
    ['2.5.29.7', 'subjectAltName'],
    ['2.5.29.8', 'issuerAltName'],
    ['2.5.29.9', 'subjectDirectoryAttributes'],
    ['2.5.29.10', 'basicConstraints'],
    ['2.5.29.11', 'nameConstraints'],
    ['2.5.29.12', 'policyConstraints'],
    ['2.5.29.13', 'basicConstraints'],
    ['2.5.29.16', 'privateKeyUsagePeriod'],
    ['2.5.29.20', 'cRLNumber'],
    ['2.5.29.21', 'cRLReason'],
    ['2.5.29.22', 'expirationDate'],
    ['2.5.29.23', 'instructionCode'],
    ['2.5.29.24', 'invalidityDate'],
    ['2.5.29.25', 'cRLDistributionPoints'],
    ['2.5.29.26', 'issuingDistributionPoint'],
    ['2.5.29.27', 'deltaCRLIndicator'],
    ['2.5.29.28', 'issuingDistributionPoint'],
    ['2.5.29.29', 'certificateIssuer'],
    ['2.5.29.33', 'policyMappings'],
    ['2.5.29.34', 'policyConstraints']
  ];

  /*** Tests for bidirectional mappings ***/
  it('should map OID → name and name → OID for all _IN entries', function () {
    bidirectional.forEach(([oid, name]) => {
      assert.strictEqual(oids[oid], name, `oids[${oid}] should be "${name}"`);
      assert.strictEqual(oids[name], oid, `oids[${name}] should be "${oid}"`);
    });
  });

  /*** Tests for unidirectional mappings ***/
  it('should map OID → name only for all _I_ entries', function () {
    unidirectional.forEach(([oid, name]) => {
      assert.strictEqual(oids[oid], name, `oids[${oid}] should be "${name}"`);
      assert.strictEqual(oids[name], undefined, `oids[${name}] should be undefined`);
    });
  });

  /*** Edge‑case checks – duplicate names and overwriting ***/
  it('should correctly handle names that appear multiple times', function () {
    // "basicConstraints" appears via _I_ twice and finally via _IN
    assert.strictEqual(oids['2.5.29.10'], 'basicConstraints');
    assert.strictEqual(oids['2.5.29.13'], 'basicConstraints');
    assert.strictEqual(oids['2.5.29.19'], 'basicConstraints'); // final _IN entry
    assert.strictEqual(oids['basicConstraints'], '2.5.29.19'); // reverse points to the last OID

    // "policyConstraints" appears via _I_ and later via _IN
    assert.strictEqual(oids['2.5.29.34'], 'policyConstraints');
    assert.strictEqual(oids['2.5.29.36'], 'policyConstraints'); // final _IN entry
    assert.strictEqual(oids['policyConstraints'], '2.5.29.36');
  });

  /*** Verify helpers are not exported ***/
  it('should not expose internal helper functions', function () {
    assert.strictEqual(oids._IN, undefined);
    assert.strictEqual(oids._I_, undefined);
  });

  /*** Unknown look‑ups ***/
  it('should return undefined for unknown OID or name', function () {
    assert.strictEqual(oids['1.2.3.4.5.6.7'], undefined);
    assert.strictEqual(oids['nonExistentName'], undefined);
  });
});
