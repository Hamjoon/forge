let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.certificateExtensionsToAsn1', function(done) {
    // shortcut references
    const asn1 = node_forge.asn1;
    const pki = node_forge.pki;

    // create a simple extension (OID 1.2.3.4, non‑critical, value "AB")
    const ext = {
      id: '1.2.3.4',
      critical: false,
      value: 'AB' // raw DER bytes as a binary string
    };

    // expected ASN.1 for a single extension
    const expectedExtAsn1 = pki.certificateExtensionToAsn1(ext);

    // call the function under test
    const result = pki.certificateExtensionsToAsn1([ext]);

    // top‑level container should be [3] EXPLICIT (context‑specific, tag 3)
    assert.strictEqual(result.tagClass, asn1.Class.CONTEXT_SPECIFIC, 'top level tagClass');
    assert.strictEqual(result.type, 3, 'top level type (tag number)');
    assert.strictEqual(result.constructed, true, 'top level constructed flag');

    // it should contain exactly one child: the SEQUENCE of extensions
    assert.strictEqual(result.value.length, 1, 'top level should have one child');

    const seq = result.value[0];
    // the child must be a universal SEQUENCE (tag 16)
    assert.strictEqual(seq.tagClass, asn1.Class.UNIVERSAL, 'sequence tagClass');
    assert.strictEqual(seq.type, asn1.Type.SEQUENCE, 'sequence type');
    assert.strictEqual(seq.constructed, true, 'sequence constructed flag');

    // the sequence should contain exactly one extension ASN.1 object
    assert.strictEqual(seq.value.length, 1, 'sequence should contain one extension');
    assert.deepStrictEqual(seq.value[0], expectedExtAsn1, 'extension ASN.1 matches expected');

    done();
  });
});