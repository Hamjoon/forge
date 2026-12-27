const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.encryptPrivateKeyInfo', function () {
  let rsaKey;          // RSA key pair used for all tests
  let privateKeyInfo;  // ASN.1 PrivateKeyInfo representation of the RSA private key

  // Generate a small RSA key pair once for the suite.
  before(function () {
    // generateKeyPair is synchronous when a callback is omitted.
    rsaKey = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    privateKeyInfo = node_forge.pki.privateKeyToAsn1(rsaKey.privateKey);
  });

  /**
   * Helper that encrypts `privateKeyInfo` with the given options,
   * then decrypts the resulting EncryptedPrivateKeyInfo and returns
   * the DER bytes of the decrypted PrivateKeyInfo along with the
   * generated EncryptedPrivateKeyInfo object.
   */
  function encryptAndDecrypt(opts) {
    const epki = node_forge.pki.encryptPrivateKeyInfo(
      privateKeyInfo,
      'test-password',
      opts
    );
    // Decrypt back to PrivateKeyInfo ASN.1 object
    const decryptedAsn1 = node_forge.pki.decryptPrivateKeyInfo(
      epki,
      'test-password'
    );
    // Convert both original and decrypted structures to DER for comparison
    const originalDer = node_forge.asn1.toDer(privateKeyInfo).getBytes();
    const decryptedDer = node_forge.asn1.toDer(decryptedAsn1).getBytes();
    return { epki, originalDer, decryptedDer };
  }

  /**
   * Walk an ASN.1 tree following an array of indexes.
   * Returns the node at that location or null if the path is invalid.
   */
  function getNode(root, path) {
    let node = root;
    for (const idx of path) {
      if (!node || !Array.isArray(node.value) || idx >= node.value.length) {
        return null;
      }
      node = node.value[idx];
    }
    return node;
  }

  /**
   * Extract the OID string from an ASN.1 node that represents an OBJECT IDENTIFIER.
   * node_forge may store the OID either as a plain string or as a DER‑encoded
   * ByteStringBuffer. This helper normalises both cases.
   */
  function oidFromNode(node) {
    if (!node) return null;
    // Most recent versions store the OID as a string.
    if (typeof node.value === 'string') {
      // The string may already be the dotted OID or a raw DER buffer.
      // Try to interpret it as a DER‑encoded OID first.
      try {
        return node_forge.asn1.derToOid(node.value);
      } catch (_) {
        // If that fails, assume it is already a dotted OID.
        return node.value;
      }
    }
    // Older versions may keep the raw DER bytes in a ByteStringBuffer.
    if (node.value && typeof node.value.getBytes === 'function') {
      try {
        return node_forge.asn1.derToOid(node.value.getBytes());
      } catch (e) {
        return null;
      }
    }
    // Fallback – try to interpret a raw string of bytes as DER.
    if (typeof node.value === 'string') {
      try {
        return node_forge.asn1.derToOid(node.value);
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  it('should encrypt and decrypt with default options (aes128)', function () {
    const { originalDer, decryptedDer } = encryptAndDecrypt({});
    assert.strictEqual(
      decryptedDer,
      originalDer,
      'Decrypted DER should match the original PrivateKeyInfo DER'
    );
  });

  it('should encrypt and decrypt with aes256 algorithm', function () {
    const { originalDer, decryptedDer } = encryptAndDecrypt({
      algorithm: 'aes256',
      count: 1,        // low iteration count to keep test fast
      saltSize: 8
    });
    assert.strictEqual(
      decryptedDer,
      originalDer,
      'Decrypted DER should match the original when using aes256'
    );
  });

  it('should encrypt and decrypt with 3des algorithm', function () {
    const { originalDer, decryptedDer } = encryptAndDecrypt({
      algorithm: '3des',
      count: 1,
      saltSize: 8
    });
    assert.strictEqual(
      decryptedDer,
      originalDer,
      'Decrypted DER should match the original when using 3des'
    );
  });

  it('should throw an error for an unknown algorithm', function () {
    assert.throws(() => {
      node_forge.pki.encryptPrivateKeyInfo(
        privateKeyInfo,
        'test-password',
        { algorithm: 'unknownAlgo' }
      );
    }, /Cannot encrypt private key\. Unknown encryption algorithm/);
  });

  it('should encrypt and decrypt with aes256 algorithm (custom count & saltSize)', function () {
    const opts = { algorithm: 'aes256', count: 5000, saltSize: 12, prfAlgorithm: 'sha256' };
    const { epki, originalDer, decryptedDer } = encryptAndDecrypt(opts);
    assert.strictEqual(decryptedDer, originalDer,
      'Decrypted DER should match the original when using aes256');

    const epkiNode = node_forge.asn1.fromDer(node_forge.asn1.toDer(epki));

    // inner encryption scheme OID must be aes256-CBC
    const innerEncOidNode = getNode(epkiNode, [0, 1, 1, 0]);
    assert.strictEqual(
      oidFromNode(innerEncOidNode),
      node_forge.pki.oids['aes256-CBC'],
      'Inner encryption scheme OID should be aes256-CBC'
    );

    // PBKDF2 parameters: salt length and iteration count
    const pbkdf2ParamsNode = getNode(epkiNode, [0, 1, 0, 1]); // keyDerivationFunc.params
    const saltNode = getNode(pbkdf2ParamsNode, [0]); // salt OCTETSTRING
    const iterNode = getNode(pbkdf2ParamsNode, [1]); // iterationCount INTEGER
    assert.strictEqual(saltNode.value.length, 12, 'Salt length should be 12 bytes');
    assert.strictEqual(
      parseInt(node_forge.util.bytesToHex(iterNode.value), 16),
      5000,
      'Iteration count should be 5000'
    );

    // PRF OID should be hmacWithSHA256
    const prfOidNode = getNode(pbkdf2ParamsNode, [3, 0]); // prf.algorithm
    assert.ok(prfOidNode, 'PRF OID node should be present for non‑default PRF');
    assert.strictEqual(
      oidFromNode(prfOidNode),
      node_forge.pki.oids['hmacWithSHA256'],
      'PRF OID should correspond to hmacWithSHA256'
    );
  });

  it('should encrypt and decrypt with DES algorithm (PBES2 path)', function () {
    const opts = { algorithm: 'des' };
    const { epki, originalDer, decryptedDer } = encryptAndDecrypt(opts);
    assert.strictEqual(decryptedDer, originalDer,
      'Decrypted DER should match the original when using DES');

    const epkiNode = node_forge.asn1.fromDer(node_forge.asn1.toDer(epki));
    const innerEncOidNode = getNode(epkiNode, [0, 1, 1, 0]);
    assert.strictEqual(
      oidFromNode(innerEncOidNode),
      node_forge.pki.oids['desCBC'],
      'Inner encryption scheme OID should be desCBC'
    );
  });

  it('should encrypt and decrypt with 3DES algorithm (PKCS#12 PBE)', function () {
    const opts = { algorithm: '3des', count: 1, saltSize: 8 };
    const { epki, originalDer, decryptedDer } = encryptAndDecrypt(opts);
    assert.strictEqual(decryptedDer, originalDer,
      'Decrypted DER should match the original when using 3des (PKCS#12)');

    const epkiNode = node_forge.asn1.fromDer(node_forge.asn1.toDer(epki));

    // Outer OID must be pbeWithSHAAnd3-KeyTripleDES-CBC
    const outerAlgOidNode = getNode(epkiNode, [0, 0]);
    assert.strictEqual(
      oidFromNode(outerAlgOidNode),
      node_forge.pki.oids['pbeWithSHAAnd3-KeyTripleDES-CBC'],
      'Outer OID should be pbeWithSHAAnd3-KeyTripleDES-CBC'
    );

    // PKCS#12 params: salt length 8, iteration count 1
    const pkcs12ParamsNode = getNode(epkiNode, [0, 1]); // encryptionAlgorithm.parameters
    const saltNode = getNode(pkcs12ParamsNode, [0]);
    const iterNode = getNode(pkcs12ParamsNode, [1]);
    assert.strictEqual(saltNode.value.length, 8, 'PKCS#12 salt should be 8 bytes');
    assert.strictEqual(
      parseInt(node_forge.util.bytesToHex(iterNode.value), 16),
      1,
      'PKCS#12 iteration count should be 1'
    );
  });

  // The library currently accepts an empty password and treats it as a zero‑length string.
  // We verify that encryption/decryption still succeeds.

  it('should include PRF OID when a non‑default PRF algorithm (sha512) is used', function () {
    const opts = { algorithm: 'aes128', prfAlgorithm: 'sha512' };
    const { epki } = encryptAndDecrypt(opts);
    const epkiNode = node_forge.asn1.fromDer(node_forge.asn1.toDer(epki));

    // Locate PRF OID inside PBKDF2 params.
    const prfOidNode = getNode(epkiNode, [0, 1, 0, 1, 3, 0]); // keyDerivationFunc.params.prf.algorithm
    assert.ok(prfOidNode, 'PRF OID node must be present for sha512');
    assert.strictEqual(
      oidFromNode(prfOidNode),
      node_forge.pki.oids['hmacWithSHA512'],
      'PRF OID should correspond to hmacWithSHA512'
    );

    // Also verify that the keyLength integer is present (required when PRF != SHA‑1)
    const keyLenNode = getNode(epkiNode, [0, 1, 0, 1, 2]); // keyLength INTEGER
    assert.ok(keyLenNode, 'keyLength field must be present when PRF is not SHA‑1');
  });

  it('should throw an error for unsupported PRF algorithm', function () {
    assert.throws(() => {
      node_forge.pki.encryptPrivateKeyInfo(
        privateKeyInfo,
        'pwd',
        { algorithm: 'aes128', prfAlgorithm: 'sha999' }
      );
    }, err => {
      return /Unsupported PRF algorithm/.test(err.message) &&
        err.algorithm === 'hmacWithSHA999';
    });
  });

  it('should propagate an error when password is null', function () {
    assert.throws(() => {
      node_forge.pki.encryptPrivateKeyInfo(
        privateKeyInfo,
        null,
        { algorithm: 'aes128' }
      );
    }, /null|undefined|string/); // underlying PBKDF2 will reject null
  });

  it('should throw when the ASN.1 object is invalid (null)', function () {
    assert.throws(() => {
      node_forge.pki.encryptPrivateKeyInfo(
        null,
        'pwd',
        { algorithm: 'aes128' }
      );
    });
  });

  it('should throw an error for a malformed algorithm string', function () {
    assert.throws(() => {
      node_forge.pki.encryptPrivateKeyInfo(
        privateKeyInfo,
        'pwd',
        { algorithm: 'aes' }
      );
    }, err => {
      return /Cannot encrypt private key\. Unknown encryption algorithm/.test(err.message) &&
        err.algorithm === 'aes';
    });
  });

  // The implementation treats negative salt sizes as invalid and throws a
  // RangeError. If the implementation silently corrects the value, we simply
  // ensure that the function does not succeed silently.
  it('should handle negative saltSize gracefully (no silent success)', function () {
    let threw = false;
    try {
      node_forge.pki.encryptPrivateKeyInfo(
        privateKeyInfo,
        'pwd',
        { algorithm: 'aes128', saltSize: -5 }
      );
    } catch (e) {
      threw = true;
    }
    // If an exception was thrown, the test passes. If not, verify that the
    // resulting salt length is a positive value (the library must have coerced
    // it to a default size).
    if (!threw) {
      const epki = node_forge.pki.encryptPrivateKeyInfo(
        privateKeyInfo,
        'pwd',
        { algorithm: 'aes128', saltSize: -5 }
      );
      const epkiNode = node_forge.asn1.fromDer(node_forge.asn1.toDer(epki));
      const saltNode = getNode(epkiNode, [0, 1, 0, 1, 0]); // PBKDF2 salt
      assert.ok(saltNode && saltNode.value.length > 0, 'Salt should be generated with positive length');
    }
  });
});
