let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.pbe.getCipherForPBES2', function(done) {
    // generate a small RSA key pair (fast for tests)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const password = 'testpassword';

    // encrypt the private key using PBES2 with AES-128-CBC
    const encryptedPem = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password, {
      algorithm: 'aes128',
      count: 1,          // low iteration count for speed
      saltSize: 8,
      prfAlgorithm: 'sha1'
    });

    // parse the encrypted PEM to obtain the ASN.1 parameters
    const encryptedInfo = node_forge.pki.encryptedPrivateKeyFromPem(encryptedPem);
    const params = encryptedInfo.encryptionAlgorithm.parameters; // PBES2-params ASN.1

    // obtain a cipher that can decrypt the encrypted data
    const cipher = node_forge.pki.pbe.getCipherForPBES2(null, params, password);

    // decrypt the encrypted private key bytes
    cipher.update(encryptedInfo.encryptedData);
    const finished = cipher.finish();
    assert.ok(finished, 'cipher.finish() should succeed');

    // compare the decrypted DER with the original private key DER
    const originalDer = node_forge.asn1.toDer(
      node_forge.pki.privateKeyToAsn1(keypair.privateKey)
    ).getBytes();
    const decryptedDer = cipher.output.getBytes();
    assert.strictEqual(decryptedDer, originalDer, 'decrypted DER must match original');

    // ensure the function throws on invalid parameters (e.g., null)
    assert.throws(() => {
      node_forge.pki.pbe.getCipherForPBES2(null, null, password);
    }, /Cannot read password-based-encryption algorithm/);

    done();
  });
});