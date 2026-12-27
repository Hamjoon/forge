let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pkcs12.pkcs12FromAsn1', function(done) {
    const forge = node_forge;

    // generate a small RSA key pair (fast for tests)
    const keyPair = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // create a self‑signed certificate
    const cert = forge.pki.createCertificate();
    cert.publicKey = keyPair.publicKey;
    cert.serialNumber = '01';

    // ---- FIX: initialise the validity object before using it ----
    cert.validity = {};                     // <‑‑ added line
    const now = new Date();
    cert.validity.notBefore = new Date(now.getTime() - 60000);
    cert.validity.notAfter  = new Date(now.getTime() + 60000);
    // -----------------------------------------------------------

    const attrs = [{name: 'commonName', value: 'example.org'}];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keyPair.privateKey, forge.md.sha256.create());

    const password = 'testPassword';

    // create PKCS#12 ASN.1 structure (password‑protected)
    const p12Asn1 = forge.pkcs12.toPkcs12Asn1(
      cert,
      keyPair.privateKey,
      password,
      {algorithm: '3des'}
    );

    // now decode it using the function under test
    const pfx = forge.pkcs12.pkcs12FromAsn1(p12Asn1, false, password);

    // basic sanity checks
    assert.strictEqual(pfx.version, 3, 'PKCS#12 version should be 3');

    // retrieve the key bag using getBags
    const keyBags = pfx.getBags({bagType: forge.pki.oids.pkcs8ShroudedKeyBag});
    const keyBagArray = keyBags[forge.pki.oids.pkcs8ShroudedKeyBag];
    assert.ok(Array.isArray(keyBagArray), 'Key bags should be an array');
    assert.ok(keyBagArray.length > 0, 'At least one key bag should be present');

    // retrieve the certificate bag
    const certBags = pfx.getBags({bagType: forge.pki.oids.certBag});
    const certBagArray = certBags[forge.pki.oids.certBag];
    assert.ok(Array.isArray(certBagArray), 'Certificate bags should be an array');
    assert.ok(certBagArray.length > 0, 'At least one certificate bag should be present');

    done();
  });
});