let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.verifyCertificateChain', function (done) {
    // Helper to create a self‑signed CA certificate
    function createRootCA() {
      const keys = node_forge.pki.rsa.generateKeyPair(1024);
      const cert = node_forge.pki.createCertificate();
      cert.publicKey = keys.publicKey;
      cert.serialNumber = '01';
      const now = new Date();
      cert.validity.notBefore = new Date(now.getTime() - 1000);
      cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
      const attrs = [{ name: 'commonName', value: 'Root CA' }];
      cert.setSubject(attrs);
      cert.setIssuer(attrs);
      cert.setExtensions([
        { name: 'basicConstraints', cA: true, pathLenConstraint: 2 },
        { name: 'keyUsage', keyCertSign: true, digitalSignature: true, cRLSign: true }
      ]);
      cert.sign(keys.privateKey, node_forge.md.sha256.create());
      return { cert, keys };
    }

    // Helper to create an intermediate CA signed by a parent
    function createIntermediateCA(parent, parentKeys, pathLen) {
      const keys = node_forge.pki.rsa.generateKeyPair(1024);
      const cert = node_forge.pki.createCertificate();
      cert.publicKey = keys.publicKey;
      cert.serialNumber = '02';
      const now = new Date();
      cert.validity.notBefore = new Date(now.getTime() - 1000);
      cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
      const attrs = [{ name: 'commonName', value: 'Intermediate CA' }];
      cert.setSubject(attrs);
      cert.setIssuer(parent.subject.attributes);
      cert.setExtensions([
        { name: 'basicConstraints', cA: true, pathLenConstraint: pathLen },
        { name: 'keyUsage', keyCertSign: true, digitalSignature: true, cRLSign: true }
      ]);
      cert.sign(parentKeys.privateKey, node_forge.md.sha256.create());
      return { cert, keys };
    }

    // Helper to create an end‑entity certificate signed by a parent
    function createLeaf(parent, parentKeys) {
      const keys = node_forge.pki.rsa.generateKeyPair(1024);
      const cert = node_forge.pki.createCertificate();
      cert.publicKey = keys.publicKey;
      cert.serialNumber = '03';
      const now = new Date();
      cert.validity.notBefore = new Date(now.getTime() - 1000);
      cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
      const attrs = [{ name: 'commonName', value: 'Leaf Cert' }];
      cert.setSubject(attrs);
      cert.setIssuer(parent.subject.attributes);
      cert.setExtensions([
        { name: 'basicConstraints', cA: false },
        { name: 'keyUsage', digitalSignature: true }
      ]);
      cert.sign(parentKeys.privateKey, node_forge.md.sha256.create());
      return { cert, keys };
    }

    // -----------------------------------------------------------------------
    // Build a valid chain: Root -> Intermediate -> Leaf
    // -----------------------------------------------------------------------
    const root = createRootCA();
    const intermediate = createIntermediateCA(root.cert, root.keys, 1);
    const leaf = createLeaf(intermediate.cert, intermediate.keys);

    const caStore = node_forge.pki.createCaStore([root.cert]);
    const chain = [leaf.cert, intermediate.cert]; // leaf first, then intermediate

    // 1. Valid chain should verify successfully
    assert.strictEqual(
      node_forge.pki.verifyCertificateChain(caStore, chain),
      true,
      'Valid certificate chain should verify'
    );

    // -----------------------------------------------------------------------
    // 2. Add an unsupported critical extension to leaf – verification must fail
    // -----------------------------------------------------------------------
    leaf.cert.extensions.push({
      name: 'unknownExtension',
      critical: true,
      value: 'foobar'
    });

    try {
      node_forge.pki.verifyCertificateChain(caStore, chain);
      assert.fail('Verification should have thrown due to unsupported critical extension');
    } catch (e) {
      assert.strictEqual(
        e.error,
        node_forge.pki.certificateError.unsupported_certificate,
        'Error should indicate unsupported critical extension'
      );
    }

    // Remove the bad extension for subsequent tests
    leaf.cert.extensions.pop();

    // -----------------------------------------------------------------------
    // 3. Expire the leaf certificate – verification must fail with expiration error
    // -----------------------------------------------------------------------
    const past = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000); // 10 days ago
    leaf.cert.validity.notBefore = new Date(past.getTime() - 1000);
    leaf.cert.validity.notAfter = new Date(past.getTime() - 1000); // already expired

    try {
      node_forge.pki.verifyCertificateChain(caStore, chain);
      assert.fail('Verification should have thrown due to expired certificate');
    } catch (e) {
      assert.strictEqual(
        e.error,
        node_forge.pki.certificateError.certificate_expired,
        'Error should indicate certificate expiration'
      );
    }

    // -----------------------------------------------------------------------
    // 4. Test pathLenConstraint violation (intermediate allows only 0 more CAs)
    // -----------------------------------------------------------------------
    // Re‑create intermediate with pathLenConstraint = 0 (no further CAs allowed)
    const intermediateZero = createIntermediateCA(root.cert, root.keys, 0);
    const leaf2 = createLeaf(intermediateZero.cert, intermediateZero.keys);
    const chain2 = [leaf2.cert, intermediateZero.cert];
    // The chain is still valid because there are no further CAs after intermediateZero.
    // To trigger the violation we add another CA layer.
    const extraIntermediate = createIntermediateCA(intermediateZero.cert, intermediateZero.keys, 0);
    const leaf3 = createLeaf(extraIntermediate.cert, extraIntermediate.keys);
    const chain3 = [leaf3.cert, extraIntermediate.cert, intermediateZero.cert];

    try {
      node_forge.pki.verifyCertificateChain(caStore, chain3);
      assert.fail('Verification should have thrown due to pathLenConstraint violation');
    } catch (e) {
      assert.strictEqual(
        e.error,
        node_forge.pki.certificateError.bad_certificate,
        'Error should indicate pathLenConstraint violation'
      );
    }

    // -----------------------------------------------------------------------
    // 5. Verify that a custom verify callback can override a failure
    // -----------------------------------------------------------------------
    // Force a failure (unsupported critical extension) but let callback accept it.
    leaf.cert.extensions.push({
      name: 'unknownExtension',
      critical: true,
      value: 'foobar'
    });
    const customVerify = function (vfd, depth, certs) {
      // Accept everything regardless of vfd
      return true;
    };
    assert.strictEqual(
      node_forge.pki.verifyCertificateChain(caStore, chain, { verify: customVerify }),
      true,
      'Custom verify callback should allow the chain despite errors'
    );

    done();
  });
});