let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.certificationRequestFromPem', function(done) {
    // 1. Generate a keypair
    const keys = node_forge.pki.rsa.generateKeyPair(512);

    // 2. Create a CSR and add subject, challengePassword and extensions
    const csr = node_forge.pki.createCertificationRequest();
    csr.publicKey = keys.publicKey;
    csr.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);

    // Add challengePassword attribute
    const challengePassword = 'mySecret';
    // Add an extensionRequest attribute with a simple subjectAltName extension
    const extensions = [{
      name: 'subjectAltName',
      altNames: [{
        type: 2, // DNS
        value: 'www.example.org'
      }]
    }];

    csr.setAttributes([{
      name: 'challengePassword',
      value: challengePassword
    }, {
      name: 'extensionRequest',
      extensions: extensions
    }]);

    // 3. Sign the CSR
    csr.sign(keys.privateKey);

    // 4. Convert CSR to PEM
    const pem = node_forge.pki.certificationRequestToPem(csr);

    // 5. Parse the PEM back into a CSR object
    const parsedCsr = node_forge.pki.certificationRequestFromPem(pem);

    // 6. Verify the signature is still valid
    assert.ok(parsedCsr.verify(), 'CSR signature should verify');

    // 7. Check that the challengePassword attribute round‑trips correctly
    const cpAttr = parsedCsr.getAttribute({ name: 'challengePassword' });
    assert.ok(cpAttr, 'challengePassword attribute should exist');
    assert.strictEqual(cpAttr.value, challengePassword, 'challengePassword value should match');

    // 8. Check that the extensionRequest attribute round‑trips correctly
    const extAttr = parsedCsr.getAttribute({ name: 'extensionRequest' });
    assert.ok(extAttr, 'extensionRequest attribute should exist');
    assert.ok(Array.isArray(extAttr.extensions), 'extensions should be an array');
    assert.strictEqual(extAttr.extensions.length, 1, 'should have one extension');
    const ext = extAttr.extensions[0];
    assert.strictEqual(ext.name, 'subjectAltName', 'extension name should match');
    assert.ok(Array.isArray(ext.altNames), 'altNames should be an array');
    assert.strictEqual(ext.altNames[0].value, 'www.example.org', 'altName value should match');

    done();
  });
});