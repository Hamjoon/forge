let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pkcs12.toPkcs12Asn1', function (done) {
    // generate a small RSA key pair (synchronous for the test)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // create a self‑signed certificate
    const cert = node_forge.pki.createCertificate();
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = new Date(now.getTime() - 60000); // 1 min ago
    cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // +1 year
    cert.publicKey = keypair.publicKey;
    const attrs = [{name: 'commonName', value: 'example.org'}];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keypair.privateKey, node_forge.md.sha256.create());

    // create PKCS#12 ASN.1 structure with a friendly name and AES encryption
    const password = 'testPassword';
    const friendlyName = 'myKey';
    const p12Asn1 = node_forge.pkcs12.toPkcs12Asn1(
      keypair.privateKey,
      cert,
      password,
      {friendlyName: friendlyName, algorithm: 'aes128'}
    );

    // encode to DER and decode back to a PKCS#12 object
    const p12Der = node_forge.asn1.toDer(p12Asn1).getBytes();
    const p12 = node_forge.pkcs12.pkcs12FromAsn1(
      node_forge.asn1.fromDer(p12Der),
      false,
      password
    );

    // ---- verify MAC is present (useMac defaults to true) ----
    assert(p12.macData, 'MAC data should be present');

    // ---- verify the private key bag ----
    const keyBags = p12.getBags({bagType: node_forge.pki.oids.pkcs8ShroudedKeyBag});
    const keyBag = keyBags[node_forge.pki.oids.pkcs8ShroudedKeyBag][0];
    assert(keyBag.key, 'Private key should be extracted');
    // compare modulus to ensure the key matches the original
    assert.strictEqual(
      keyBag.key.n.toString(16),
      keypair.privateKey.n.toString(16),
      'Extracted private key modulus should match original'
    );

    // ---- verify the certificate bag and friendly name attribute ----
    const certBags = p12.getBags({bagType: node_forge.pki.oids.certBag});
    const certBag = certBags[node_forge.pki.oids.certBag][0];
    assert(certBag.cert, 'Certificate should be extracted');
    // compare subject common name
    const subjectCN = certBag.cert.subject.getField('CN').value;
    assert.strictEqual(subjectCN, 'example.org', 'Certificate subject CN should match');

    // friendlyName attribute is stored in bagAttributes
    const attrs = certBag.attributes;
    assert(attrs && attrs.friendlyName, 'Friendly name attribute should exist');
    assert.strictEqual(
      attrs.friendlyName[0],
      friendlyName,
      'Friendly name should match the one supplied'
    );

    done();
  });
});