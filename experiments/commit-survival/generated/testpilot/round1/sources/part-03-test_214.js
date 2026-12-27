let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.pki.certificateExtensionsFromAsn1', function(done) {
    // Build a minimal ASN.1 structure that mimics the Extensions sequence.
    // Extension ::= SEQUENCE {
    //   extnID      OBJECT IDENTIFIER,
    //   critical    BOOLEAN OPTIONAL,
    //   extnValue   OCTET STRING
    // }
    // We'll use a dummy OID "1.2.3.4", set critical = true, and an empty OCTET STRING.
    const asn1 = node_forge.asn1;

    // Create the inner Extension SEQUENCE
    const extension = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // extnID
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer('1.2.3.4').getBytes()
        ),
        // critical = true
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.BOOLEAN,
          false,
          String.fromCharCode(0xFF) // DER encoding for BOOLEAN TRUE
        ),
        // extnValue = empty OCTET STRING
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OCTETSTRING,
          false,
          '' // empty value
        )
      ]
    );

    // Wrap the Extension in an outer SEQUENCE (extseq) as expected by the function
    const extseq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [extension]
    );

    // Finally, the top‑level Extensions SEQUENCE containing the extseq
    const exts = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [extseq]
    );

    // Call the function under test
    const result = node_forge.pki.certificateExtensionsFromAsn1(exts);

    // Verify that we got exactly one extension object back
    assert.strictEqual(Array.isArray(result), true, 'Result should be an array');
    assert.strictEqual(result.length, 1, 'Result array should contain one element');

    // Verify the parsed fields
    const parsed = result[0];
    assert.strictEqual(parsed.id, '1.2.3.4', 'OID should match the one we encoded');
    assert.strictEqual(parsed.critical, true, 'Critical flag should be true');
    // extnValue was an empty OCTET STRING, so the parsed value should be an empty string/Buffer
    // node-forge returns the raw bytes as a string
    assert.strictEqual(parsed.value, '', 'Extension value should be empty');

    done();
  });
});