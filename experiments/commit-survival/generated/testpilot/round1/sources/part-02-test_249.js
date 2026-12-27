let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.createCaStore', function (done) {
    // ---------- Create a simple CA ----------
    const caKeys = node_forge.pki.rsa.generateKeyPair(512);
    const caCert = node_forge.pki.createCertificate();
    caCert.publicKey = caKeys.publicKey;
    caCert.serialNumber = '01';
    caCert.validity.notBefore = new Date();
    caCert.validity.notAfter = new Date();
    caCert.validity.notAfter.setFullYear(caCert.validity.notBefore.getFullYear() + 1);

    const caAttrs = [{ name: 'commonName', value: 'Test CA' }];
    caCert.setSubject(caAttrs);
    caCert.setIssuer(caAttrs);
    caCert.setExtensions([{
      name: 'basicConstraints',
      cA: true
    }, {
      name: 'keyUsage',
      keyCertSign: true,
      digitalSignature: true,
      nonRepudiation: true,
      keyEncipherment: true,
      dataEncipherment: true
    }]);
    caCert.sign(caKeys.privateKey, node_forge.md.sha256.create());

    // ---------- Create a leaf certificate signed by the CA ----------
    const leafKeys = node_forge.pki.rsa.generateKeyPair(512);
    const leafCert = node_forge.pki.createCertificate();
    leafCert.publicKey = leafKeys.publicKey;
    leafCert.serialNumber = '02';
    leafCert.validity.notBefore = new Date();
    leafCert.validity.notAfter = new Date();
    leafCert.validity.notAfter.setFullYear(leafCert.validity.notBefore.getFullYear() + 1);

    const leafAttrs = [{ name: 'commonName', value: 'Test Leaf' }];
    leafCert.setSubject(leafAttrs);
    // Use the full subject attributes from the CA certificate for the issuer
    leafCert.setIssuer(caCert.subject.attributes);
    leafCert.setExtensions([{
      name: 'basicConstraints',
      cA: false
    }, {
      name: 'keyUsage',
      digitalSignature: true,
      keyEncipherment: true
    }]);
    leafCert.sign(caKeys.privateKey, node_forge.md.sha256.create());

    // ---------- Build a CA store ----------
    const caPem = node_forge.pki.certificateToPem(caCert);
    const caStore = node_forge.pki.createCaStore([caPem]);

    // ---------- Verify the chain ----------
    // The chain must contain the leaf and, optionally, any intermediates.
    // Including the CA certificate here makes the verification explicit.
    const verified = node_forge.pki.verifyCertificateChain(caStore, [leafCert, caCert]);
    assert.ok(verified, 'Leaf certificate should verify against the CA store');

    // Ensure the returned object is a CA store (has a getCertificate method)
    assert.strictEqual(typeof caStore.getCertificate, 'function');

    done();
  });
});