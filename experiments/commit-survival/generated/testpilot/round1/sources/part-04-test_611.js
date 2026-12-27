let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pkcs12.pkcs12FromAsn1', function(done) {
    const forge = node_forge;

    // generate a small RSA key pair (512 bits is enough for a fast test)
    const keys = forge.pki.rsa.generateKeyPair(512);

    // create a self‑signed certificate
    const cert = forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey, forge.md.sha256.create());

    // create a PKCS#12 container (no `forge.pkcs12.create` in node‑forge)
    const password = 'testpassword';
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(
      keys.privateKey,          // private key
      cert,                    // certificate (or array of certs)
      password,                // password
      { friendlyName: 'mycert' } // options – friendly name, etc.
    );

    // decode the ASN.1 back to a PKCS#12 object
    const parsed = forge.pkcs12.pkcs12FromAsn1(p12Asn1, false, password);

    // retrieve the bag by friendlyName and verify the certificate
    // we ask for cert bags (OID 1.2.840.113549.1.12.10.1.3)
    const bags = parsed.getBags({
      friendlyName: 'mycert',
      bagType: forge.pki.oids.certBag
    });

    // `bags` is an object keyed by the bag type OID
    const certBags = bags[forge.pki.oids.certBag];
    assert.ok(certBags, 'cert bag should exist');
    assert.ok(certBags.length > 0, 'cert bag should contain at least one entry');

    const parsedCert = certBags[0].cert;
    assert.ok(parsedCert, 'parsed certificate should be present');
    assert.strictEqual(
      parsedCert.serialNumber,
      cert.serialNumber,
      'certificate serial numbers should match'
    );

    done();
  });
});