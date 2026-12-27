let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.pbe.getCipherForPBES2', function (done) {
    // generate a small RSA key pair (fast for tests)
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const password = 'testpassword';

    // encrypt the private key using PBES2 with AES-128-CBC
    const encryptedPem = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password, {
      algorithm: 'aes128',
      count: 1,          // low iteration count for speed
      saltSize: 8,
      prfAlgorithm: 'sha1'
    });

    // -------------------------------------------------------------------------
    // 1️⃣  Get the PBES2 parameters.
    // -------------------------------------------------------------------------
    // `encryptedPrivateKeyFromPem` should give us an object that contains the
    // ASN.1 parameters, but older versions of node‑forge sometimes omit the
    // `encryptionAlgorithm` field.  To make the test robust we fall back to a
    // manual ASN.1 decode when necessary.
    let encryptedInfo = node_forge.pki.encryptedPrivateKeyFromPem(encryptedPem);
    let params = encryptedInfo.encryptionAlgorithm && encryptedInfo.encryptionAlgorithm.parameters;

    // Fallback – manual decode of the PEM → DER → ASN.1 structure.
    if (!params) {
      const pemMessage = node_forge.pem.decode(encryptedPem)[0]; // {type, body, ...}
      const encryptedAsn1 = node_forge.asn1.fromDer(pemMessage.body);
      // EncryptedPrivateKeyInfo ::= SEQUENCE {
      //   encryptionAlgorithm  EncryptionAlgorithmIdentifier,
      //   encryptedData       EncryptedData }
      const encryptionAlgorithm = encryptedAsn1.value[0]; // SEQUENCE
      // EncryptionAlgorithmIdentifier ::= SEQUENCE {
      //   algorithm   OBJECT IDENTIFIER,
      //   parameters  ANY DEFINED BY algorithm OPTIONAL }
      params = encryptionAlgorithm.value[1]; // the PBES2‑params ASN.1 object
      // Re‑create the same shape that `encryptedPrivateKeyFromPem` would have
      // returned so the rest of the test can stay unchanged.
      encryptedInfo = {
        encryptionAlgorithm: { parameters: params },
        encryptedData: encryptedAsn1.value[1].value // OCTET STRING → raw bytes
      };
    }

    // -------------------------------------------------------------------------
    // 2️⃣  Obtain a cipher that can decrypt the encrypted data.
    // -------------------------------------------------------------------------
    const cipher = node_forge.pki.pbe.getCipherForPBES2(null, params, password);

    // -------------------------------------------------------------------------
    // 3️⃣  Decrypt the encrypted private key bytes.
    // -------------------------------------------------------------------------
    cipher.update(encryptedInfo.encryptedData);
    const finished = cipher.finish();
    assert.ok(finished, 'cipher.finish() should succeed');

    // -------------------------------------------------------------------------
    // 4️⃣  Compare the decrypted DER with the original private key DER.
    // -------------------------------------------------------------------------
    const originalDer = node_forge.asn1.toDer(
      node_forge.pki.privateKeyToAsn1(keypair.privateKey)
    ).getBytes();
    const decryptedDer = cipher.output.getBytes();
    assert.strictEqual(decryptedDer, originalDer, 'decrypted DER must match original');

    // -------------------------------------------------------------------------
    // 5️⃣  Ensure the function throws on invalid parameters (e.g., null).
    // -------------------------------------------------------------------------
    assert.throws(() => {
      node_forge.pki.pbe.getCipherForPBES2(null, null, password);
    }, /Cannot read password-based-encryption algorithm/);

    done();
  });
});