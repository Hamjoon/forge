let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.certificateExtensionFromAsn1', function (done) {
    // Create a basicConstraints extension object.
    // Adding the OID (`id`) fixes the undefined‑split error that occurs
    // when the library tries to derive the OID from the name.
    const originalExt = {
      id: node_forge.pki.oids.basicConstraints, // <-- explicit OID
      name: 'basicConstraints',
      cA: true,
      critical: true
    };

    // Convert the extension to ASN.1 using the library's helper.
    const asn1Ext = node_forge.pki.certificateExtensionToAsn1(originalExt);
    // Convert the ASN.1 back to a JavaScript extension object.
    const parsedExt = node_forge.pki.certificateExtensionFromAsn1(asn1Ext);

    // Verify that the round‑trip preserved the important fields.
    assert.strictEqual(parsedExt.name, originalExt.name, 'extension name should match');
    assert.strictEqual(parsedExt.cA, originalExt.cA, 'cA flag should match');
    assert.strictEqual(parsedExt.critical, originalExt.critical, 'critical flag should match');

    // Also ensure that optional fields that were not set are undefined.
    assert.strictEqual(parsedExt.pathLenConstraint, undefined,
      'pathLenConstraint should be undefined when not set');

    done();
  });
});