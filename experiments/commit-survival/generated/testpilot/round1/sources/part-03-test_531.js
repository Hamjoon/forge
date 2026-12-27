let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge'); // use a single import for all forge APIs

describe('test node_forge', function () {
  it('test node-forge.pkcs7.createSignedData', function (done) {
    // generate a small RSA key pair (synchronous style via callback)
    forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      assert.ifError(err);

      // -------------------------------------------------
      // 1️⃣  Create a self‑signed certificate
      // -------------------------------------------------
      let cert = forge.pki.createCertificate();
      cert.publicKey = keypair.publicKey;
      cert.serialNumber = '01';
      cert.validity.notBefore = new Date();
      cert.validity.notAfter = new Date();
      cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
      const attrs = [{ name: 'commonName', value: 'example.org' }];
      cert.setSubject(attrs);
      cert.setIssuer(attrs);
      cert.sign(keypair.privateKey, forge.md.sha256.create());

      // -------------------------------------------------
      // 2️⃣  Build the SignedData object
      // -------------------------------------------------
      let p7 = forge.pkcs7.createSignedData();

      // PKCS#7 expects a ByteStringBuffer, not a plain string.
      p7.content = forge.util.createBuffer('Hello, PKCS#7!');

      // Add a signer – explicitly request a digest algorithm.
      p7.addSigner({
        certificate: cert,
        key: keypair.privateKey,
        digestAlgorithm: forge.pki.oids.sha256 // or simply 'sha256'
      });

      // Attach the certificate so the verifier can find it.
      p7.addCertificate(cert);

      // Sign the data.  The default is a detached signature; we want an
      // attached one (so the signature is actually generated).
      p7.sign({ detached: false });

      // -------------------------------------------------
      // 3️⃣  Assertions
      // -------------------------------------------------
      // Verify that a signerInfo was created and contains a signature
      assert(p7.signerInfos, 'signerInfos should be defined');
      assert(Array.isArray(p7.signerInfos), 'signerInfos should be an array');
      assert.strictEqual(p7.signerInfos.length, 1, 'exactly one signerInfo expected');

      const signerInfo = p7.signerInfos[0];
      assert(signerInfo.signature, 'signature should be present');
      assert(signerInfo.signature.length > 0, 'signature should not be empty');

      // Convert to ASN.1 and perform a few sanity checks
      const asn1 = p7.toAsn1();
      assert.strictEqual(
        asn1.type,
        forge.asn1.Type.SEQUENCE,
        'top level should be a SEQUENCE'
      );
      // The first element is the contentType OID, the second is the SignedData [0] container
      assert(
        Array.isArray(asn1.value) && asn1.value.length === 2,
        'ContentInfo should have two elements'
      );

      done();
    });
  });
});