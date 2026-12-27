let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pkcs12.toPkcs12Asn1', function(done) {
    // generate a small RSA key pair (sync version for simplicity)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // create a self‑signed certificate
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keypair.publicKey;
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = new Date(now.getTime() - 60000); // 1 min ago
    cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // +1 year
    const attrs = [{name: 'commonName', value: 'example.org'}];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keypair.privateKey, node_forge.md.sha256.create());

    // create PKCS#12 ASN.1 structure
    const password = 'testPassword';
    const p12Asn1 = node_forge.pkcs12.toPkcs12Asn1(
      keypair.privateKey,
      cert,
      password,
      {friendlyName: 'mykey'}
    );

    // encode to DER
    const der = node_forge.asn1.toDer(p12Asn1).getBytes();

    // decode back to a PKCS#12 object
    const p12 = node_forge.pkcs12.pkcs12FromAsn1(
      node_forge.asn1.fromDer(der),
      false,
      password
    );

    // verify that a key bag exists
    const keyBags = p12.getBags({bagType: node_forge.pki.oids.pkcs8ShroudedKeyBag});
    assert.ok(keyBags[node_forge.pki.oids.pkcs8ShroudedKeyBag], 'Key bag missing');
    assert.strictEqual(keyBags[node_forge.pki.oids.pkcs8ShroudedKeyBag].length, 1,
      'Expected exactly one key bag');

    // verify that a certificate bag exists
    const certBags = p12.getBags({bagType: node_forge.pki.oids.certBag});
    assert.ok(certBags[node_forge.pki.oids.certBag], 'Certificate bag missing');
    assert.strictEqual(certBags[node_forge.pki.oids.certBag].length, 1,
      'Expected exactly one certificate bag');

    // verify friendly name attribute
    const bag = keyBags[node_forge.pki.oids.pkcs8ShroudedKeyBag][0];
    const friendlyNameAttr = bag.attributes.friendlyName;
    assert.ok(friendlyNameAttr, 'Friendly name attribute missing');
    assert.strictEqual(friendlyNameAttr[0], 'mykey', 'Friendly name does not match');

    done();
  });
});