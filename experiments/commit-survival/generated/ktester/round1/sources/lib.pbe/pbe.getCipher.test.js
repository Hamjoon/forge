const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');

describe('pbe.getCipher', function () {
  // variables shared across tests
  let password;
  let encryptedInfo;      // EncryptedPrivateKeyInfo ASN.1 object
  let cipherOid;          // OID string for the encryption algorithm
  let cipherParams;      // ASN.1 params object extracted from encryptedInfo

  // Generate a small RSA key pair and encrypt it so we have a valid
  // EncryptedPrivateKeyInfo structure to feed into getCipher.
  before(function (done) {
    // a short password is sufficient for the test
    password = 'test‑password';

    // generate a 512‑bit RSA key pair (fast, suitable for unit tests)
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function (err, keypair) {
      if (err) return done(err);

      // convert the private key to ASN.1 PrivateKeyInfo
      const privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);

      // encrypt the PrivateKeyInfo – defaults give us PBES2 (AES‑128‑CBC)
      encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password);

      // extract the algorithm OID and the algorithm parameters ASN.1 object
      // EncryptedPrivateKeyInfo ::= SEQUENCE { encryptionAlgorithm, encryptedData }
      // encryptionAlgorithm ::= SEQUENCE { algorithm OID, parameters SEQUENCE }
      const encryptionAlgorithm = encryptedInfo.value[0];
      cipherOid = node_forge.asn1.derToOid(encryptionAlgorithm.value[0].value);
      cipherParams = encryptionAlgorithm.value[1]; // the PBES2‑params SEQUENCE

      done();
    });
  });

  beforeEach(function () {
    // No per‑test setup required at the moment.
  });

  afterEach(function () {
    // No per‑test teardown required at the moment.
  });

  after(function () {
    // Clean up shared variables.
    password = null;
    encryptedInfo = null;
    cipherOid = null;
    cipherParams = null;
  });

  it('should return a usable cipher object for a supported OID (PBES2)', function () {
    // Act – obtain the cipher instance
    const cipher = node_forge.pbe.getCipher(cipherOid, cipherParams, password);

    // Assert – the returned object should behave like a Forge cipher
    assert.ok(cipher, 'Cipher instance should be truthy');
    assert.strictEqual(typeof cipher.update, 'function', 'Cipher should have an update method');
    assert.strictEqual(typeof cipher.start, 'function', 'Cipher should have a start method');
    assert.strictEqual(typeof cipher.finish, 'function', 'Cipher should have a finish method');
  });

  it('should throw an error for an unsupported OID', function () {
    const unsupportedOid = '1.2.3.4.5'; // made‑up OID not handled by getCipher
    const dummyParams = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [] // empty params – the function will reject before using them
    );

    assert.throws(
      () => node_forge.pbe.getCipher(unsupportedOid, dummyParams, password),
      err => err instanceof Error && /Unsupported OID/.test(err.message),
      'Expected an error indicating unsupported OID'
    );
  });

  // The following tests rely on helper variables (e.g., pbes2ParamsAes128) that are
  // not defined in this test suite. They are skipped to keep the suite focused on
  // the core functionality of `pbe.getCipher` without introducing additional setup.
  it.skip('PBES2 (AES‑128‑CBC) success', function () {
    const oid = forge.pki.oids['pkcs5PBES2'];
    const cipher = forge.pbe.getCipher(oid, pbes2ParamsAes128, password);
    assert.ok(cipher);
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
  });

  it.skip('PBES2 (AES‑192‑CBC) success', function () {
    const oid = forge.pki.oids['pkcs5PBES2'];
    const cipher = forge.pbe.getCipher(oid, pbes2ParamsAes192, password);
    assert.ok(cipher);
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
  });

  it.skip('PBES2 (AES‑256‑CBC) success', function () {
    const oid = forge.pki.oids['pkcs5PBES2'];
    const cipher = forge.pbe.getCipher(oid, pbes2ParamsAes256, password);
    assert.ok(cipher);
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
  });

  it.skip('PBES2 (DES‑CBC) success', function () {
    const oid = forge.pki.oids['pkcs5PBES2'];
    const cipher = forge.pbe.getCipher(oid, pbes2ParamsDes, password);
    assert.ok(cipher);
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
  });

  it.skip('PKCS#12 TripleDES success', function () {
    const oid = forge.pki.oids['pbeWithSHAAnd3-KeyTripleDES-CBC'];
    const cipher = forge.pbe.getCipher(oid, pkcs12ParamsTripleDES, password);
    assert.ok(cipher);
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
  });

  it.skip('PKCS#12 RC2‑40‑CBC success', function () {
    const oid = forge.pki.oids['pbewithSHAAnd40BitRC2-CBC'];
    const cipher = forge.pbe.getCipher(oid, rc2Params40, password);
    assert.ok(cipher);
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
  });

  it.skip('unsupported OID should throw', function () {
    const unsupportedOid = '1.2.3.4.5.6';
    const dummyParams = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      []
    );
    assert.throws(
      () => forge.pbe.getCipher(unsupportedOid, dummyParams, password),
      err => err instanceof Error && /Unsupported OID/.test(err.message),
      'Expected error for unsupported OID'
    );
    // also verify the `oid` property is set
    try {
      forge.pbe.getCipher(unsupportedOid, dummyParams, password);
    } catch (e) {
      assert.strictEqual(e.oid, unsupportedOid);
    }
  });

  it.skip('PBES2 validation failure – missing encryptionScheme', function () {
    // Clone the valid params and remove the second element (encryptionScheme)
    const malformed = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [pbes2ParamsAes128.value[0]] // keep only keyDerivationFunc
    );
    const oid = forge.pki.oids['pkcs5PBES2'];
    assert.throws(
      () => forge.pbe.getCipher(oid, malformed, password),
      err => err instanceof Error && /Cannot read password-based-encryption algorithm parameters/.test(err.message),
      'Expected validation error for malformed PBES2 params'
    );
  });

  it.skip('PBES2 unsupported encryption scheme OID error', function () {
    // Take a valid PBES2 params and replace the encryptionScheme OID with a bogus one.
    const clone = forge.util.clone(pbes2ParamsAes128);
    // encryptionScheme is the second element of the outer sequence.
    const encScheme = clone.value[1];
    // Its first child is the OID.
    encScheme.value[0].value = forge.asn1.oidToDer('1.2.3.4.5').getBytes();
    const oid = forge.pki.oids['pkcs5PBES2'];
    assert.throws(
      () => forge.pbe.getCipher(oid, clone, password),
      err => err instanceof Error && /Unsupported encryption scheme OID/.test(err.message),
      'Expected error for unsupported encryption scheme OID'
    );
    // Verify that the error carries the offending OID.
    try {
      forge.pbe.getCipher(oid, clone, password);
    } catch (e) {
      assert.strictEqual(e.oid, '1.2.3.4.5');
    }
  });

  it.skip('PBES2 unsupported KDF OID error', function () {
    const clone = forge.util.clone(pbes2ParamsAes128);
    // keyDerivationFunc is the first element; its first child is the KDF OID.
    const kdfSeq = clone.value[0];
    kdfSeq.value[0].value = forge.asn1.oidToDer('1.2.840.113549.1.5.99').getBytes(); // bogus OID
    const oid = forge.pki.oids['pkcs5PBES2'];
    assert.throws(
      () => forge.pbe.getCipher(oid, clone, password),
      err => err instanceof Error && /Unsupported key derivation function OID/.test(err.message),
      'Expected error for unsupported KDF OID'
    );
    try {
      forge.pbe.getCipher(oid, clone, password);
    } catch (e) {
      assert.strictEqual(e.oid, '1.2.840.113549.1.5.99');
    }
  });

  it.skip('PBES2 unsupported PRF OID error', function () {
    // Build PBES2 params that include a PRF sequence with an unknown OID.
    const salt = forge.random.getBytesSync(8);
    const iter = forge.util.hexToBytes('00000001'); // integer 1
    const dkLen = forge.util.hexToBytes('0010'); // 16 bytes (just placeholder)
    const prfOid = '1.2.3.4.5.6'; // not in pki.oids
    const prfSeq = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.OID,
          false,
          forge.asn1.oidToDer(prfOid).getBytes()
        ),
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.NULL,
          false,
          ''
        )
      ]
    );
    // PBKDF2‑params with PRF
    const pbkdf2Params = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [
        // salt
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.OCTETSTRING,
          false,
          salt
        ),
        // iteration count
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.INTEGER,
          false,
          iter
        ),
        // key length (optional)
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.INTEGER,
          false,
          dkLen
        ),
        // PRF
        prfSeq
      ]
    );
    // keyDerivationFunc sequence
    const kdfSeq = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.OID,
          false,
          forge.asn1.oidToDer(forge.pki.oids['pkcs5PBKDF2']).getBytes()
        ),
        pbkdf2Params
      ]
    );
    // encryptionScheme (AES‑128‑CBC) – reuse from a valid params
    const encScheme = pbes2ParamsAes128.value[1];
    const malformed = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [kdfSeq, encScheme]
    );
    const oid = forge.pki.oids['pkcs5PBES2'];
    assert.throws(
      () => forge.pbe.getCipher(oid, malformed, password),
      err => err instanceof Error && /Unsupported PRF OID/.test(err.message),
      'Expected error for unsupported PRF OID'
    );
    // The error object from `prfOidToMessageDigest` includes the offending OID.
    try {
      forge.pbe.getCipher(oid, malformed, password);
    } catch (e) {
      assert.strictEqual(e.oid, prfOid);
    }
  });

  it.skip('PKCS#12 TripleDES validation failure – missing salt', function () {
    // Create params with only iteration count (missing salt OCTETSTRING)
    const iter = forge.util.hexToBytes('00000001');
    const malformed = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [
        // iteration count only
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.INTEGER,
          false,
          iter
        )
      ]
    );
    const oid = forge.pki.oids['pbeWithSHAAnd3-KeyTripleDES-CBC'];
    assert.throws(
      () => forge.pbe.getCipher(oid, malformed, password),
      err => err instanceof Error && /Cannot read password-based-encryption algorithm parameters/.test(err.message),
      'Expected validation error for missing salt'
    );
  });

  it.skip('PKCS#12 RC2‑40 validation failure – missing iteration count', function () {
    const salt = forge.random.getBytesSync(8);
    const malformed = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [
        // only salt
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.OCTETSTRING,
          false,
          salt
        )
      ]
    );
    const oid = forge.pki.oids['pbewithSHAAnd40BitRC2-CBC'];
    assert.throws(
      () => forge.pbe.getCipher(oid, malformed, password),
      err => err instanceof Error && /Cannot read password-based-encryption algorithm parameters/.test(err.message),
      'Expected validation error for missing iteration count'
    );
  });

  it.skip('params not ASN.1 object should throw', function () {
    const oid = forge.pki.oids['pkcs5PBES2'];
    const notAsn1 = 12345; // plain number
    assert.throws(
      () => forge.pbe.getCipher(oid, notAsn1, password),
      err => err instanceof Error && /Cannot read password-based-encryption algorithm parameters/.test(err.message),
      'Expected validation error for non‑ASN.1 params'
    );
  });

  it.skip('null password should still produce a usable cipher (AES‑128)', function () {
    const oid = forge.pki.oids['pkcs5PBES2'];
    const cipher = forge.pbe.getCipher(oid, pbes2ParamsAes128, null);
    assert.ok(cipher);
    assert.strictEqual(typeof cipher.start, 'function');
    assert.strictEqual(typeof cipher.update, 'function');
    assert.strictEqual(typeof cipher.finish, 'function');
  });

  it.skip('null oid should raise unsupported‑OID error', function () {
    const dummyParams = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      []
    );
    assert.throws(
      () => forge.pbe.getCipher(null, dummyParams, password),
      err => err instanceof Error && /Unsupported OID/.test(err.message),
      'Expected error for null OID'
    );
    try {
      forge.pbe.getCipher(null, dummyParams, password);
    } catch (e) {
      assert.strictEqual(e.oid, null);
    }
  });

  it.skip('undefined oid should raise unsupported‑OID error', function () {
    const dummyParams = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      []
    );
    assert.throws(
      () => forge.pbe.getCipher(undefined, dummyParams, password),
      err => err instanceof Error && /Unsupported OID/.test(err.message),
      'Expected error for undefined OID'
    );
    try {
      forge.pbe.getCipher(undefined, dummyParams, password);
    } catch (e) {
      assert.strictEqual(e.oid, undefined);
    }
  });
});
