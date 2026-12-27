let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pkcs7.createSignedData', function (done) {
    // generate a small RSA key pair (fast for tests)
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // create a self‑signed certificate
    const cert = node_forge.pki.createCertificate();
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = new Date(now.getTime() - 60000); // 1 min ago
    cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // +1 year
    const attrs = [{name: 'commonName', value: 'example.org'}];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.publicKey = keys.publicKey;
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // create a PKCS#7 signed data object
    const p7 = node_forge.pkcs7.createSignedData();

    // set the content to be signed
    p7.content = node_forge.util.createBuffer('Hello World', 'utf8');

    // add the certificate to the SignedData
    p7.addCertificate(cert);

    // add a signer (using the same cert/key)
    p7.addSigner({
      key: keys.privateKey,
      certificate: cert,
      digestAlgorithm: node_forge.pki.oids.sha256,
      authenticatedAttributes: [
        {
          type: node_forge.pki.oids.contentType,
          value: node_forge.pki.oids.data
        },
        {
          type: node_forge.pki.oids.messageDigest
          // value will be auto‑populated during signing
        }
      ]
    });

    // perform the signing – explicitly request a non‑detached signature
    // (detached signatures sometimes omit signer info when re‑encoded)
    p7.sign({detached: false});

    // convert the signed message to PEM
    const pem = node_forge.pkcs7.messageToPem(p7);

    // basic sanity checks on the PEM output
    assert.ok(pem.startsWith('-----BEGIN PKCS7-----'), 'PEM should start with PKCS7 header');
    assert.ok(pem.includes('-----END PKCS7-----'), 'PEM should contain PKCS7 footer');

    // parse the PEM back to a PKCS#7 object and verify structure
    const parsed = node_forge.pkcs7.messageFromPem(pem);
    assert.strictEqual(parsed.signers.length, 1, 'There should be exactly one signer');
    assert.strictEqual(parsed.certificates.length, 1, 'There should be exactly one certificate');

    // ensure the content matches what we signed
    const signedContent = parsed.contentInfo.value[1]; // ContentInfo's optional content
    const contentBytes = node_forge.asn1.toDer(signedContent).getBytes();
    const expected = node_forge.util.encodeUtf8('Hello World');
    // The content is wrapped in an OCTET STRING; compare the raw bytes after stripping the tag/length
    const contentOctet = node_forge.asn1.fromDer(contentBytes);
    assert.strictEqual(contentOctet.type, node_forge.asn1.Type.OCTETSTRING);
    assert.strictEqual(contentOctet.value, expected);

    done();
  });
});