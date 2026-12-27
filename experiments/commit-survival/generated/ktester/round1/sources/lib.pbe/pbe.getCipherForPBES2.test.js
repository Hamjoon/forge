const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to deep‑clone an ASN.1 object using DER round‑trip.
 */
function cloneAsn1(obj) {
  return node_forge.asn1.fromDer(node_forge.asn1.toDer(obj).getBytes());
}

/**
 * Helper that creates a minimal PrivateKeyInfo ASN.1 object.
 * The content does not matter – we only need something that can be
 * encrypted/decrypted.
 */
function createDummyPrivateKeyInfo() {
  // PrivateKeyInfo ::= SEQUENCE {}
  return node_forge.asn1.create(
    node_forge.asn1.Class.UNIVERSAL,
    node_forge.asn1.Type.SEQUENCE,
    true,
    [] // empty sequence
  );
}

describe('pbe.getCipherForPBES2', function () {
  const password = 'test‑password';

  it('should return a usable decryption cipher for a valid PBES2 structure (AES‑128‑CBC)', function () {
    const pkInfo = createDummyPrivateKeyInfo();

    // encrypt with known options so we can later decrypt
    const encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(pkInfo, password, {
      algorithm: 'aes128', // forces AES‑128‑CBC
      count: 1000,
      saltSize: 8
    });

    // encryptedInfo is:
    // SEQUENCE {
    //   encryptionAlgorithm (SEQ { OID pkcs5PBES2, params })
    //   encryptedData OCTET STRING
    // }
    const encryptionAlgorithm = encryptedInfo.value[0];
    const params = encryptionAlgorithm.value[1]; // PBES2‑params sequence
    const encryptedData = encryptedInfo.value[1].value; // OCTET STRING bytes

    // obtain the decryption cipher via the function under test
    const cipher = node_forge.pbe.getCipherForPBES2(
      node_forge.pki.oids['pkcs5PBES2'],
      params,
      password
    );

    // decrypt the encrypted data
    const encryptedBuf = node_forge.util.createBuffer(encryptedData);
    cipher.update(encryptedBuf);
    const ok = cipher.finish();
    assert.ok(ok, 'cipher.finish() should succeed');

    // the output should be the original PrivateKeyInfo DER
    const decryptedDer = cipher.output;
    const decryptedInfo = node_forge.asn1.fromDer(decryptedDer);
    assert.deepStrictEqual(decryptedInfo, pkInfo, 'decrypted ASN.1 must match original');
  });

  it('should throw when the KDF OID is not pkcs5PBKDF2', function () {
    const pkInfo = createDummyPrivateKeyInfo();
    const encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(pkInfo, password, {
      algorithm: 'aes128',
      count: 1000,
      saltSize: 8
    });

    // capture the PBES2‑params
    const encryptionAlgorithm = encryptedInfo.value[0];
    const params = encryptionAlgorithm.value[1]; // PBES2‑params

    // Replace the first OID (kdfOid) with a bogus OID.
    const bogusOid = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.OID,
      false,
      node_forge.asn1.oidToDer('1.2.3.4').getBytes()
    );

    const clonedParams = cloneAsn1(params);
    // keyDerivationFunc is the first element of the PBES2‑params SEQUENCE
    // its OID is the first element of that SEQUENCE.
    clonedParams.value[0].value[0] = bogusOid; // keyDerivationFunc.oid

    assert.throws(() => {
      node_forge.pbe.getCipherForPBES2(
        node_forge.pki.oids['pkcs5PBES2'],
        clonedParams,
        password
      );
    }, err => {
      return err instanceof Error &&
        /Unsupported key derivation function OID/.test(err.message);
    });
  });

  it('should throw when the encryption scheme OID is unsupported', function () {
    const pkInfo = createDummyPrivateKeyInfo();
    const encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(pkInfo, password, {
      algorithm: 'aes128',
      count: 1000,
      saltSize: 8
    });

    // capture the PBES2‑params
    const encryptionAlgorithm = encryptedInfo.value[0];
    const params = encryptionAlgorithm.value[1];

    // Replace the encryptionScheme OID with an unsupported one (e.g., 1.2.3.4).
    const unsupportedEncOid = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.OID,
      false,
      node_forge.asn1.oidToDer('1.2.3.4').getBytes()
    );

    const clonedParams = cloneAsn1(params);
    // encryptionScheme is the second element of the PBES2‑params SEQUENCE
    // its OID is the first element of that SEQUENCE.
    clonedParams.value[1].value[0] = unsupportedEncOid; // encryptionScheme.oid

    assert.throws(() => {
      node_forge.pbe.getCipherForPBES2(
        node_forge.pki.oids['pkcs5PBES2'],
        clonedParams,
        password
      );
    }, err => {
      return err instanceof Error &&
        /Unsupported encryption scheme OID/.test(err.message);
    });
  });

  it('should throw when the supplied params do not match the validator', function () {
    // an empty SEQUENCE will definitely fail validation
    const badParams = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      []
    );

    assert.throws(() => {
      node_forge.pbe.getCipherForPBES2(
        node_forge.pki.oids['pkcs5PBES2'],
        badParams,
        password
      );
    }, err => {
      return err instanceof Error &&
        /Cannot read password-based-encryption algorithm parameters/.test(err.message);
    });
  });

  it('should throw when the PRF OID is unsupported', function () {
    const pkInfo = createDummyPrivateKeyInfo();
    const encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(pkInfo, password, {
      algorithm: 'aes128',
      count: 1000,
      saltSize: 8
    });

    // capture the PBES2‑params and then inject an unknown PRF OID
    const encryptionAlgorithm = encryptedInfo.value[0];
    const params = encryptionAlgorithm.value[1];

    const clonedParams = cloneAsn1(params);

    // Navigate to PBKDF2‑params (keyDerivationFunc -> params)
    const kdfParams = clonedParams.value[0].value[1]; // PBKDF2‑params SEQUENCE

    // Construct a bogus PRF sequence: OID 1.2.3.4 + NULL
    const bogusPrf = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.OID,
          false,
          node_forge.asn1.oidToDer('1.2.3.4').getBytes()
        ),
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.NULL,
          false,
          ''
        )
      ]
    );

    // PBKDF2‑params normally has [salt, iterationCount]; we add the PRF as third element.
    kdfParams.value[2] = bogusPrf;

    assert.throws(() => {
      node_forge.pbe.getCipherForPBES2(
        node_forge.pki.oids['pkcs5PBES2'],
        clonedParams,
        password
      );
    }, err => {
      return err instanceof Error &&
        /Unsupported PRF OID/.test(err.message);
    });
  });
});
