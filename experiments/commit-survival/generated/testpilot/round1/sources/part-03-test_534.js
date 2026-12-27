let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.pkcs7.createSignedData', function (done) {
    // --------------------------------------------------------------
    // 1. Generate a temporary RSA key pair
    // --------------------------------------------------------------
    const pki = node_forge.pki;
    const keys = pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 });

    // --------------------------------------------------------------
    // 2. Create a self‑signed certificate for the generated key pair
    // --------------------------------------------------------------
    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // --------------------------------------------------------------
    // 3. Build a PKCS#7 SignedData object
    // --------------------------------------------------------------
    const p7 = node_forge.pkcs7.createSignedData();
    // Set some arbitrary content to be signed
    p7.content = node_forge.util.createBuffer('Hello, world!');
    // Attach the certificate so verification can locate it
    p7.addCertificate(cert);
    // Add a signer using the generated private key and certificate
    p7.addSigner({
      key: keys.privateKey,
      certificate: cert,
      digestAlgorithm: node_forge.pki.oids.sha256,
    });
    // Perform the signing operation
    p7.sign();

    // --------------------------------------------------------------
    // 4. Manual verification (node‑forge does not implement p7.verify())
    // --------------------------------------------------------------
    // Grab the first (and only) signerInfo that was created during signing.
    const signerInfo = p7.signerInfos[0];
    // Compute the message digest of the signed content (the same algorithm
    // that was used when creating the signature – SHA‑256 in this case).
    const md = node_forge.md.sha256.create();
    md.update(p7.content.getBytes());

    // Verify the RSA signature using the public key from the certificate.
    // `signerInfo.signature` is a raw byte string; `md.digest().getBytes()`
    // returns the hash that was signed.
    const verified = keys.publicKey.verify(
      md.digest().getBytes(),
      signerInfo.signature
    );

    // --------------------------------------------------------------
    // 5. Assert that verification succeeded
    // --------------------------------------------------------------
    assert.strictEqual(
      verified,
      true,
      'PKCS#7 signature verification failed (manual verification)'
    );

    done();
  });
});