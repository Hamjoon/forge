let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.createCaStore', function(done) {
    const forge = node_forge;
    const pki = forge.pki;

    // Helper to create a self‑signed CA certificate
    function createSelfSignedCert(commonName) {
      const keys = pki.rsa.generateKeyPair(512);
      const cert = pki.createCertificate();
      cert.publicKey = keys.publicKey;
      cert.serialNumber = (Math.floor(Math.random() * 100000)).toString();
      const attrs = [{ name: 'commonName', value: commonName }];
      cert.setSubject(attrs);
      cert.setIssuer(attrs);
      cert.validity.notBefore = new Date();
      cert.validity.notAfter = new Date();
      cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
      cert.setExtensions([{
        name: 'basicConstraints',
        cA: true
      }]);
      cert.sign(keys.privateKey, forge.md.sha256.create());
      return { cert, privateKey: keys.privateKey };
    }

    // Helper to create a leaf certificate signed by a given CA
    function createSignedCert(commonName, caCert, caKey) {
      const keys = pki.rsa.generateKeyPair(512);
      const cert = pki.createCertificate();
      cert.publicKey = keys.publicKey;
      cert.serialNumber = (Math.floor(Math.random() * 100000)).toString();
      const subjectAttrs = [{ name: 'commonName', value: commonName }];
      cert.setSubject(subjectAttrs);
      cert.setIssuer(caCert.subject.attributes);
      cert.validity.notBefore = new Date();
      cert.validity.notAfter = new Date();
      cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
      cert.setExtensions([{
        name: 'basicConstraints',
        cA: false
      }]);
      cert.sign(caKey, forge.md.sha256.create());
      return { cert, privateKey: keys.privateKey };
    }

    // Create a CA and a leaf certificate
    const ca = createSelfSignedCert('Test CA');
    const leaf = createSignedCert('Test Leaf', ca.cert, ca.privateKey);

    // Create a CA store with the CA certificate (as PEM string)
    const caPem = pki.certificateToPem(ca.cert);
    const caStore = pki.createCaStore([caPem]);

    // ---- Initial checks ----
    // CA should be present, leaf should not
    // NOTE: hasCertificate expects the same type that was added (PEM string or cert object)
    // Since we added the CA as a PEM string, we query with the PEM string.
    assert.strictEqual(caStore.hasCertificate(caPem), true, 'CA should be in store');
    // Leaf hasn't been added yet, so we can query with either form – using PEM for consistency.
    const leafPem = pki.certificateToPem(leaf.cert);
    assert.strictEqual(caStore.hasCertificate(leafPem), false, 'Leaf should not be in store yet');

    // Adding the leaf certificate (using PEM string) should succeed
    caStore.addCertificate(leafPem);
    assert.strictEqual(caStore.hasCertificate(leafPem), true, 'Leaf should be added to store');

    // Adding the same leaf again must not create duplicates
    const beforeList = caStore.listAllCertificates();
    caStore.addCertificate(leafPem);
    const afterList = caStore.listAllCertificates();
    assert.strictEqual(afterList.length, beforeList.length, 'Duplicate add must not increase count');

    // getIssuer should return the CA for the leaf
    const issuer = caStore.getIssuer(leaf.cert);
    assert.ok(issuer, 'Issuer should be found');
    assert.strictEqual(issuer.serialNumber, ca.cert.serialNumber, 'Issuer should be the CA certificate');

    // listAllCertificates should contain exactly two certificates
    const allCerts = caStore.listAllCertificates();
    assert.strictEqual(allCerts.length, 2, 'Store should contain two certificates');
    const hashes = allCerts.map(c => c.serialNumber);
    assert.ok(hashes.includes(ca.cert.serialNumber), 'CA present in list');
    assert.ok(hashes.includes(leaf.cert.serialNumber), 'Leaf present in list');

    // ---- Removal tests ----
    // Remove leaf and verify it disappears
    const removedLeaf = caStore.removeCertificate(leaf.cert);
    assert.ok(removedLeaf, 'Removed leaf should be returned');
    assert.strictEqual(removedLeaf.serialNumber, leaf.cert.serialNumber, 'Removed leaf matches');
    assert.strictEqual(caStore.hasCertificate(leafPem), false, 'Leaf should no longer be in store');

    // Remove CA and verify store becomes empty
    const removedCa = caStore.removeCertificate(caPem);
    assert.ok(removedCa, 'Removed CA should be returned');
    assert.strictEqual(removedCa.serialNumber, ca.cert.serialNumber, 'Removed CA matches');
    assert.strictEqual(caStore.listAllCertificates().length, 0, 'Store should be empty after removing CA');

    done();
  });
});