const assert = require('assert');
const node_forge = require('node-forge');
const forge = node_forge; // alias for convenience

describe('pbe.getCipherForPKCS12PBE', function () {
  // common test data
  const password = 'testPassword';
  const salt = '12345678'; // 8‑byte salt
  const iterations = 1; // use a low iteration count for speed
  const plainText = 'Hello, PKCS#12 PBE!';

  // ASN.1 helper to build the PKCS#12 PBE params structure
  function createPbeParams(saltBytes, iter) {
    // salt OCTET STRING
    const saltAsn1 = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.OCTETSTRING,
      false,
      saltBytes
    );
    // iteration INTEGER
    const iterAsn1 = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.INTEGER,
      false,
      forge.util.hexToBytes(iter.toString(16))
    );
    // SEQUENCE { salt, iterations }
    return forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [saltAsn1, iterAsn1]
    );
  }

  // Helper to derive key/IV using the same internal function as the implementation
  function deriveKeyAndIv(oid, password, saltBytes, iter) {
    const saltBuf = new forge.util.ByteBuffer(saltBytes);
    // key material (id = 1)
    const keyLen = (oid === forge.pki.oids['pbeWithSHAAnd3-KeyTripleDES-CBC']) ? 24 : 5;
    const key = forge.pki.pbe.generatePkcs12Key(password, saltBuf, 1, iter, keyLen);
    // IV material (id = 2) – always 8 bytes for both algorithms
    const iv = forge.pki.pbe.generatePkcs12Key(password, saltBuf, 2, iter, 8);
    return {key, iv};
  }

  before(function () {
    // nothing to set up globally
  });

  beforeEach(function () {
    // nothing to set up per test
  });

  afterEach(function () {
    // nothing to clean up per test
  });

  after(function () {
    // nothing to clean up globally
  });

  it('should return a working TripleDES decryption cipher', function () {
    const oid = forge.pki.oids['pbeWithSHAAnd3-KeyTripleDES-CBC'];
    const params = createPbeParams(salt, iterations);

    // Derive key and IV the same way the library does
    const {key, iv} = deriveKeyAndIv(oid, password, salt, iterations);

    // Encrypt the plaintext with the derived key/IV
    const encCipher = forge.des.createEncryptionCipher(key);
    encCipher.start(iv);
    encCipher.update(forge.util.createBuffer(plainText));
    encCipher.finish();
    const encrypted = encCipher.output.getBytes();

    // Obtain the decryption cipher via the function under test
    const decCipher = forge.pki.pbe.getCipherForPKCS12PBE(oid, params, password);
    decCipher.update(forge.util.createBuffer(encrypted));
    const ok = decCipher.finish();
    assert.strictEqual(ok, true, 'Decryption should finish successfully');

    const decrypted = decCipher.output.getBytes();
    assert.strictEqual(decrypted, plainText, 'Decrypted text must match original');
  });

  it('should return a working RC2‑40 decryption cipher', function () {
    const oid = forge.pki.oids['pbewithSHAAnd40BitRC2-CBC'];
    const params = createPbeParams(salt, iterations);

    // Derive key and IV
    const {key, iv} = deriveKeyAndIv(oid, password, salt, iterations);

    // Encrypt with RC2‑40 (key length 5 bytes, 40‑bit)
    const encCipher = forge.rc2.createEncryptionCipher(key, 40);
    encCipher.start(iv, null);
    encCipher.update(forge.util.createBuffer(plainText));
    encCipher.finish();
    const encrypted = encCipher.output.getBytes();

    // Decrypt using the cipher returned by the function under test
    const decCipher = forge.pki.pbe.getCipherForPKCS12PBE(oid, params, password);
    decCipher.update(forge.util.createBuffer(encrypted));
    const ok = decCipher.finish();
    assert.strictEqual(ok, true, 'RC2 decryption should finish successfully');

    const decrypted = decCipher.output.getBytes();
    assert.strictEqual(decrypted, plainText, 'RC2 decrypted text must match original');
  });

  it('should throw for an unsupported OID', function () {
    const unsupportedOid = '1.2.3.4.5.6'; // random OID not in the whitelist
    const params = createPbeParams(salt, iterations);
    assert.throws(() => {
      forge.pki.pbe.getCipherForPKCS12PBE(unsupportedOid, params, password);
    }, /Unsupported OID/);
  });

    it('should throw for a null OID (treated as unsupported)', function () {
        const params = createPbeParams(salt, iterations);
        assert.throws(
          () => forge.pki.pbe.getCipherForPKCS12PBE(null, params, password),
          err => {
            assert.strictEqual(
              err.message,
              'Cannot read PKCS #12 PBE data block. Unsupported OID.'
            );
            assert.strictEqual(err.oid, null);
            return true;
          }
        );
      });

    it('should throw when the params object does not match the validator', function () {
        const oid = forge.pki.oids['pbeWithSHAAnd3-KeyTripleDES-CBC'];
        // malformed params: SEQUENCE containing only an INTEGER (no salt)
        const malformedParams = forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.SEQUENCE,
          true,
          [
            forge.asn1.create(
              forge.asn1.Class.UNIVERSAL,
              forge.asn1.Type.INTEGER,
              false,
              forge.asn1.integerToDer(1234).getBytes()
            )
          ]
        );
    
        assert.throws(
          () => forge.pki.pbe.getCipherForPKCS12PBE(oid, malformedParams, password),
          err => {
            assert.strictEqual(
              err.message,
              'Cannot read password-based-encryption algorithm parameters. ASN.1 object is not a supported EncryptedPrivateKeyInfo.'
            );
            // the validator should have populated the errors array
            assert.ok(Array.isArray(err.errors));
            assert.ok(err.errors.length > 0);
            return true;
          }
        );
      });

    it('should throw when params is not an ASN.1 object', function () {
        const oid = forge.pki.oids['pbeWithSHAAnd3-KeyTripleDES-CBC'];
        const notAsn1 = 'this is not an ASN.1 object';
        assert.throws(
          () => forge.pki.pbe.getCipherForPKCS12PBE(oid, notAsn1, password),
          err => {
            assert.strictEqual(
              err.message,
              'Cannot read password-based-encryption algorithm parameters. ASN.1 object is not a supported EncryptedPrivateKeyInfo.'
            );
            assert.ok(Array.isArray(err.errors));
            assert.ok(err.errors.length > 0);
            return true;
          }
        );
      });
});
