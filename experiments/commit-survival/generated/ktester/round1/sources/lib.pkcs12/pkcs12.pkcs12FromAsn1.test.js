const assert = require('assert');
const node_forge = require('node-forge');

describe('pkcs12.pkcs12FromAsn1', function () {
  // shared fixtures
  let keyPair;
  let cert;
  let p12NoPwdAsn1;
  let p12PwdAsn1;
  const password = 'correct‑horsebattery';

  // Helper to create a minimal self‑signed certificate
  function _createSelfSignedCertificate(keys) {
    const cert = node_forge.pki.createCertificate();
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.publicKey = keys.publicKey;
    cert.sign(keys.privateKey, node_forge.md.sha256.create());
    return cert;
  }

  before(function () {
    // generate a small RSA key pair (synchronous)
    keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 });
    cert = _createSelfSignedCertificate(keyPair);

    // PKCS#12 without password (default options, MAC is still generated)
    p12NoPwdAsn1 = node_forge.pkcs12.toPkcs12Asn1(
      keyPair.privateKey,
      cert,
      null,
      { useMac: true } // MAC is on by default, but be explicit
    );

    // PKCS#12 with password protection
    p12PwdAsn1 = node_forge.pkcs12.toPkcs12Asn1(
      keyPair.privateKey,
      cert,
      password,
      { useMac: true }
    );
  });

  beforeEach(function () {
    // nothing to set up per test right now
  });

  afterEach(function () {
    // nothing to tear down per test right now
  });

  after(function () {
    // nothing to clean up globally
  });

  it('should parse a PKCS#12 structure without a password', function () {
    const pfx = node_forge.pkcs12.pkcs12FromAsn1(p12NoPwdAsn1, true);
    // basic sanity checks
    assert.strictEqual(pfx.version, 3, 'PFX version should be 3');
    assert.ok(Array.isArray(pfx.safeContents), 'safeContents should be an array');
    assert.ok(pfx.safeContents.length > 0, 'there should be at least one SafeContents entry');

    // verify that we can retrieve the private key bag
    const bags = pfx.getBags({ bagType: node_forge.pki.oids.keyBag });
    assert.ok(bags[node_forge.pki.oids.keyBag], 'keyBag should be present');
    assert.ok(bags[node_forge.pki.oids.keyBag][0].key, 'private key should be parsed');
  });

  it('should parse a PKCS#12 structure with the correct password', function () {
    const pfx = node_forge.pkcs12.pkcs12FromAsn1(p12PwdAsn1, true, password);
    assert.strictEqual(pfx.version, 3);
    assert.ok(pfx.safeContents.length > 0);

    // retrieve the certificate bag
    const certBags = pfx.getBags({ bagType: node_forge.pki.oids.certBag });
    assert.ok(certBags[node_forge.pki.oids.certBag], 'certBag should be present');
    const firstCert = certBags[node_forge.pki.oids.certBag][0].cert;
    assert.ok(firstCert, 'certificate should be parsed');
    // compare subject common name to ensure we got the right cert
    const subjectCN = firstCert.subject.getField('CN').value;
    assert.strictEqual(subjectCN, 'example.org');
  });

  it('should reject parsing when an incorrect password is supplied', function () {
    assert.throws(() => {
      node_forge.pkcs12.pkcs12FromAsn1(p12PwdAsn1, true, 'wrong‑password');
    }, /PKCS#12 MAC could not be verified/);
  });

  it('should throw an error when given non‑PKCS#12 ASN.1 data', function () {
    // create a simple INTEGER ASN.1 object (definitely not a PFX)
    const bogus = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      '01'
    );

    assert.throws(() => {
      node_forge.pkcs12.pkcs12FromAsn1(bogus, true);
    }, /Cannot read PKCS#12 PFX/);
  });
});
