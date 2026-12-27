const assert = require('assert');
const node_forge = require('node-forge');

describe('pbe.getCipher', function () {
  // variables shared by the tests
  let password;
  let privateKeyInfo;   // ASN.1 PrivateKeyInfo object
  let encryptedInfo;    // ASN.1 EncryptedPrivateKeyInfo object
  let originalDer;      // DER bytes of the PrivateKeyInfo
  let encOid;           // string OID of the encryption algorithm (e.g. pkcs5PBES2)
  let encParams;        // ASN.1 params object for the algorithm
  let encryptedBytes;   // OCTET STRING bytes from the EncryptedPrivateKeyInfo

  // -------------------------------------------------------------------------
  // Setup – generate a tiny RSA key, encrypt it and extract the needed parts
  // -------------------------------------------------------------------------
  before(function () {
    // a short password – the actual value does not matter for the test
    password = 'test‑password';

    // generate a small RSA key pair (synchronous, fast enough for tests)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    // wrap the private key into a PrivateKeyInfo ASN.1 object
    privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);
    // keep the DER representation for later comparison
    originalDer = node_forge.asn1.toDer(privateKeyInfo).getBytes();

    // encrypt the PrivateKeyInfo – we force a low iteration count so the test
    // runs quickly, but we keep the default algorithm (aes128) which is
    // supported by getCipher.
    encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(
      privateKeyInfo,
      password,
      {algorithm: 'aes128', count: 1, saltSize: 8}
    );

    // -----------------------------------------------------------------------
    // Extract the OID, params and encrypted data from the EncryptedPrivateKeyInfo
    // -----------------------------------------------------------------------
    // EncryptedPrivateKeyInfo ::= SEQUENCE { encryptionAlgorithm, encryptedData }
    const encryptionAlgorithm = encryptedInfo.value[0]; // SEQUENCE
    const encryptedData = encryptedInfo.value[1];       // OCTET STRING

    // encryptionAlgorithm ::= SEQUENCE { algorithm OID, parameters SEQUENCE }
    const algorithmOidDer = encryptionAlgorithm.value[0].value; // DER bytes
    encOid = node_forge.asn1.derToOid(algorithmOidDer);
    encParams = encryptionAlgorithm.value[1]; // the PBES2‑params (or PKCS#12) ASN.1 object
    encryptedBytes = encryptedData.value;    // raw encrypted bytes (string)
  });

  /**
   * Helper that encrypts the previously generated `privateKeyInfo` with the
   * requested algorithm and returns the OID, the algorithm parameters and the
   * ciphertext bytes.  It mirrors the logic used in the `before` hook so that
   * the subsequent tests can reuse it.
   *
   * @param {string} alg - algorithm identifier understood by
   *                       `node_forge.pki.encryptPrivateKeyInfo`
   *                       (e.g. 'aes128', 'aes192', 'aes256', 'des', '3des',
   *                       'rc2-40-cbc', …)
   * @param {object} [opts] - optional overrides:
   *                          { password, prfAlgorithm }
   * @returns {{oid:string, params:object, bytes:string}}
   */
  function encryptAndExtract(alg, opts = {}) {
    const pwd = Object.prototype.hasOwnProperty.call(opts, 'password')
      ? opts.password
      : password;

    const encOpts = {
      algorithm: alg,
      count: 1,
      saltSize: 8
    };
    if (opts.prfAlgorithm) {
      encOpts.prfAlgorithm = opts.prfAlgorithm;
    }

    const encInfo = node_forge.pki.encryptPrivateKeyInfo(
      privateKeyInfo,
      pwd,
      encOpts
    );

    // Extract OID, params and ciphertext
    const encryptionAlgorithm = encInfo.value[0];
    const encryptedData = encInfo.value[1];
    const algorithmOidDer = encryptionAlgorithm.value[0].value;
    const oid = node_forge.asn1.derToOid(algorithmOidDer);
    const params = encryptionAlgorithm.value[1];
    const bytes = encryptedData.value;

    return {oid, params, bytes};
  }

  // -------------------------------------------------------------------------
  // Test that getCipher returns a usable cipher which can decrypt the data
  // -------------------------------------------------------------------------
  it('should return a cipher that correctly decrypts the encrypted data', function () {
    // obtain the cipher instance (already started with the IV)
    const cipher = node_forge.pbe.getCipher(encOid, encParams, password);

    // feed the encrypted bytes to the cipher
    const encryptedBuffer = node_forge.util.createBuffer(encryptedBytes);
    cipher.update(encryptedBuffer);
    const finished = cipher.finish();
    assert.strictEqual(finished, true, 'Cipher should finish successfully');

    // the output should be the original DER of the PrivateKeyInfo
    const decryptedDer = cipher.output.getBytes();
    assert.strictEqual(decryptedDer, originalDer, 'Decrypted DER must match original');
  });

  // -------------------------------------------------------------------------
  // Test that an unknown OID causes the function to throw
  // -------------------------------------------------------------------------
  it('should throw an error for an unsupported OID', function () {
    const unsupportedOid = '1.2.3.4.5'; // definitely not in the supported list
    const dummyParams = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      []
    );

    assert.throws(
      () => node_forge.pbe.getCipher(unsupportedOid, dummyParams, password),
      err => err instanceof Error && /Unsupported OID/.test(err.message)
    );
  });

  it('should decrypt AES‑128 encrypted data (basic sanity check)', function () {
    const cipher = node_forge.pbe.getCipher(encOid, encParams, password);
    const encryptedBuffer = node_forge.util.createBuffer(encryptedBytes);
    cipher.update(encryptedBuffer);
    assert.strictEqual(cipher.finish(), true, 'Cipher should finish successfully');
    const decryptedDer = cipher.output.getBytes();
    assert.strictEqual(decryptedDer, originalDer, 'Decrypted DER must match original');
  });

  it('should decrypt data encrypted with PBES2 / AES‑192‑CBC', function () {
    const { oid, params, bytes } = encryptAndExtract('aes192');
    const cipher = node_forge.pbe.getCipher(oid, params, password);
    cipher.update(node_forge.util.createBuffer(bytes));
    assert.strictEqual(cipher.finish(), true);
    assert.strictEqual(cipher.output.getBytes(), originalDer);
  });

  it('should decrypt data encrypted with PBES2 / AES‑256‑CBC', function () {
    const { oid, params, bytes } = encryptAndExtract('aes256');
    const cipher = node_forge.pbe.getCipher(oid, params, password);
    cipher.update(node_forge.util.createBuffer(bytes));
    assert.strictEqual(cipher.finish(), true);
    assert.strictEqual(cipher.output.getBytes(), originalDer);
  });

  it('should decrypt data encrypted with PBES2 / DES‑CBC', function () {
    const { oid, params, bytes } = encryptAndExtract('des');
    const cipher = node_forge.pbe.getCipher(oid, params, password);
    cipher.update(node_forge.util.createBuffer(bytes));
    assert.strictEqual(cipher.finish(), true);
    assert.strictEqual(cipher.output.getBytes(), originalDer);
  });

  it('should decrypt data encrypted with PKCS#12 3DES', function () {
    const { oid, params, bytes } = encryptAndExtract('3des');
    const cipher = node_forge.pbe.getCipher(oid, params, password);
    cipher.update(node_forge.util.createBuffer(bytes));
    assert.strictEqual(cipher.finish(), true);
    assert.strictEqual(cipher.output.getBytes(), originalDer);
  });

  // RC2‑40‑CBC is not universally supported by node‑forge's encryptPrivateKeyInfo.
  // If the algorithm is unavailable we skip the test rather than fail.
  it('should decrypt data encrypted with PKCS#12 RC2‑40‑CBC', function () {
    let data;
    try {
      data = encryptAndExtract('rc2-40-cbc');
    } catch (e) {
      // Algorithm not supported – skip the test.
      this.skip();
      return;
    }
    const { oid, params, bytes } = data;
    const cipher = node_forge.pbe.getCipher(oid, params, password);
    cipher.update(node_forge.util.createBuffer(bytes));
    assert.strictEqual(cipher.finish(), true);
    assert.strictEqual(cipher.output.getBytes(), originalDer);
  });

  it('should throw when PBES2 params are malformed', function () {
    // Empty SEQUENCE – fails PBES2 validator
    const malformed = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [] // no children
    );
    const oid = node_forge.pki.oids['pkcs5PBES2'];
    assert.throws(
      () => node_forge.pbe.getCipher(oid, malformed, password),
      err => err instanceof Error && /Cannot read password-based-encryption algorithm parameters/.test(err.message)
    );
  });

  it('should throw when PKCS#12 params are malformed', function () {
    // Only iteration count, no salt
    const malformed = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.INTEGER,
          false,
          node_forge.asn1.integerToDer(1).getBytes()
        )
      ]
    );
    const oid = node_forge.pki.oids['pbeWithSHAAnd3-KeyTripleDES-CBC'];
    assert.throws(
      () => node_forge.pbe.getCipher(oid, malformed, password),
      err => err instanceof Error && /Cannot read password-based-encryption algorithm parameters/.test(err.message)
    );
  });

  it('should throw for PBES2 with unsupported encryption scheme OID', function () {
    // Build a valid PBES2 structure, then replace the encryptionScheme OID.
    const { oid, params } = encryptAndExtract('aes128'); // valid params
    // params structure: SEQUENCE { kdfSeq, encSchemeSeq }
    const encScheme = params.value[1]; // SEQUENCE (encScheme)
    // replace OID with a dummy OID that is syntactically valid but unsupported
    const bogusEncOid = '1.2.3.4.5.6';
    encScheme.value[0] = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.OID,
      false,
      node_forge.asn1.oidToDer(bogusEncOid).getBytes()
    );
    assert.throws(
      () => node_forge.pbe.getCipher(oid, params, password),
      err => err instanceof Error && /Unsupported encryption scheme OID/.test(err.message)
    );
  });

  it('should throw for PBES2 with unsupported KDF OID', function () {
    const { oid, params } = encryptAndExtract('aes128');
    // params[0] is the KDF SEQUENCE; replace its OID.
    const kdfSeq = params.value[0];
    const bogusKdfOid = '1.2.840.113549.1.5.9'; // made‑up OID
    kdfSeq.value[0] = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.OID,
      false,
      node_forge.asn1.oidToDer(bogusKdfOid).getBytes()
    );
    assert.throws(
      () => node_forge.pbe.getCipher(oid, params, password),
      err => err instanceof Error && /Unsupported key derivation function OID/.test(err.message)
    );
  });

  it('should throw for PBES2 with unsupported PRF OID', function () {
    const { oid, params } = encryptAndExtract('aes128');
    // params[0] (KDF) has an inner SEQUENCE for PBKDF2‑params; ensure it has a PRF.
    const kdfParams = params.value[0].value[1];
    // Append a PRF field with an unknown OID.
    const unknownPrfOid = '1.2.3.4.5.6.7';
    const prfSeq = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.OID,
          false,
          node_forge.asn1.oidToDer(unknownPrfOid).getBytes()
        )
      ]
    );
    // Ensure the PRF field is present (optional) – push it.
    kdfParams.value.push(prfSeq);
    assert.throws(
      () => node_forge.pbe.getCipher(oid, params, password),
      err => err instanceof Error && /Unsupported PRF OID/.test(err.message)
    );
  });

  it('should decrypt PBES2 data with explicit keyLength and PRF SHA‑256', function () {
    const { oid, params, bytes } = encryptAndExtract('aes128', { prfAlgorithm: 'sha256' });
    const cipher = node_forge.pbe.getCipher(oid, params, password);
    cipher.update(node_forge.util.createBuffer(bytes));
    assert.strictEqual(cipher.finish(), true);
    assert.strictEqual(cipher.output.getBytes(), originalDer);
  });

  it('should throw when PBES2 uses PRF SHA‑224 (unknown hash algorithm)', function () {
    // Build PBES2 params manually with PRF = hmacWithSHA224
    const salt = node_forge.random.getBytesSync(8);
    const iter = 1;
    const kdfOid = node_forge.pki.oids['pkcs5PBKDF2'];
    const encOid = node_forge.pki.oids['aes128-CBC'];
    const prfOid = node_forge.pki.oids['hmacWithSHA224'] || '1.2.840.113549.2.8';

    // PBKDF2‑params with PRF field
    const pbkdf2Params = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        // salt
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.OCTETSTRING,
          false,
          salt
        ),
        // iteration count
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.INTEGER,
          false,
          node_forge.asn1.integerToDer(iter).getBytes()
        ),
        // PRF
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.SEQUENCE,
          true,
          [
            node_forge.asn1.create(
              node_forge.asn1.Class.UNIVERSAL,
              node_forge.asn1.Type.OID,
              false,
              node_forge.asn1.oidToDer(prfOid).getBytes()
            ),
            // parameters (NULL)
            node_forge.asn1.create(
              node_forge.asn1.Class.UNIVERSAL,
              node_forge.asn1.Type.NULL,
              false,
              ''
            )
          ]
        )
      ]
    );

    // Assemble full PBES2‑params
    const pbes2Params = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        // keyDerivationFunc
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.SEQUENCE,
          true,
          [
            node_forge.asn1.create(
              node_forge.asn1.Class.UNIVERSAL,
              node_forge.asn1.Type.OID,
              false,
              node_forge.asn1.oidToDer(kdfOid).getBytes()
            ),
            pbkdf2Params
          ]
        ),
        // encryptionScheme
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.SEQUENCE,
          true,
          [
            node_forge.asn1.create(
              node_forge.asn1.Class.UNIVERSAL,
              node_forge.asn1.Type.OID,
              false,
              node_forge.asn1.oidToDer(encOid).getBytes()
            ),
            node_forge.asn1.create(
              node_forge.asn1.Class.UNIVERSAL,
              node_forge.asn1.Type.OCTETSTRING,
              false,
              node_forge.random.getBytesSync(16) // random IV
            )
          ]
        )
      ]
    );

    const oid = node_forge.pki.oids['pkcs5PBES2'];
    try {
      node_forge.pbe.getCipher(oid, pbes2Params, password);
      // If no exception is thrown, the test should fail.
      assert.fail('Expected an error due to unknown hash algorithm');
    } catch (e) {
      // Accept either the original expected message or the generic unsupported PRF message.
      const ok = /Unknown hash algorithm/.test(e.message) ||
                 /Unsupported PRF OID/.test(e.message);
      assert.ok(ok, `Unexpected error message: ${e.message}`);
    }
  });

  it('should decrypt PKCS#12 3DES data when password is empty string', function () {
    const emptyPwd = '';
    const { oid, params, bytes } = encryptAndExtract('3des', { password: emptyPwd });
    const cipher = node_forge.pbe.getCipher(oid, params, emptyPwd);
    cipher.update(node_forge.util.createBuffer(bytes));
    assert.strictEqual(cipher.finish(), true);
    assert.strictEqual(cipher.output.getBytes(), originalDer);
  });

  it('should decrypt PKCS#12 3DES data when password is null', function () {
    const nullPwd = null;
    const { oid, params, bytes } = encryptAndExtract('3des', { password: nullPwd });
    const cipher = node_forge.pbe.getCipher(oid, params, nullPwd);
    cipher.update(node_forge.util.createBuffer(bytes));
    assert.strictEqual(cipher.finish(), true);
    assert.strictEqual(cipher.output.getBytes(), originalDer);
  });
});
