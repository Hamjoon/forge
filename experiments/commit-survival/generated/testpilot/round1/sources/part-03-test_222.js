let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.pki.certificateExtensionsToAsn1', function (done) {
    // Create a small set of extensions – include the OID explicitly (id) to avoid
    // lookup failures that cause “Cannot read properties of undefined (reading 'split')”.
    const exts = [
      {
        // Explicit OID prevents the internal lookup from returning undefined.
        id: node_forge.pki.oids.basicConstraints,
        cA: true,
        critical: true
      },
      {
        id: node_forge.pki.oids.keyUsage,
        digitalSignature: true,
        keyEncipherment: true,
        // critical is false – the BOOLEAN will be omitted.
        critical: false
      }
    ];

    // Convert the extensions to an ASN.1 structure
    const asn1 = node_forge.pki.certificateExtensionsToAsn1(exts);

    // The result should be a SEQUENCE
    assert.strictEqual(
      asn1.type,
      node_forge.asn1.Type.SEQUENCE,
      'Result should be a SEQUENCE'
    );

    // The SEQUENCE should contain one child per extension
    assert.strictEqual(
      asn1.value.length,
      exts.length,
      'Number of ASN.1 children should match extensions'
    );

    // Verify the first extension (basicConstraints)
    const firstExt = asn1.value[0]; // SEQUENCE for the first extension
    // OID is the first element of the extension SEQUENCE
    const oid = firstExt.value[0].value;
    assert.strictEqual(
      oid,
      node_forge.pki.oids.basicConstraints,
      'OID should match basicConstraints'
    );

    // Critical flag is present and true for the first extension
    const critical = firstExt.value[1];
    assert.strictEqual(
      critical.type,
      node_forge.asn1.Type.BOOLEAN,
      'Critical flag should be a BOOLEAN'
    );
    assert.strictEqual(
      critical.value,
      true,
      'Critical flag should be true'
    );

    // Verify the second extension (keyUsage) has no critical flag (or false)
    const secondExt = asn1.value[1];
    // The OID for keyUsage
    const oid2 = secondExt.value[0].value;
    assert.strictEqual(
      oid2,
      node_forge.pki.oids.keyUsage,
      'OID should match keyUsage'
    );

    // Since critical is false, the BOOLEAN may be omitted; ensure no BOOLEAN present
    const hasBoolean = secondExt.value.some(
      child => child.type === node_forge.asn1.Type.BOOLEAN
    );
    assert.strictEqual(
      hasBoolean,
      false,
      'Critical flag should be omitted for non‑critical extension'
    );

    done();
  });
});