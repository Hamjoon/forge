let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.certificationRequestFromAsn1', function (done) {
    // generate a small RSA key pair (synchronous)
    const keys = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // create a CSR and sign it
    const csr = node_forge.pki.createCertificationRequest();
    csr.publicKey = keys.publicKey;

    // set the subject
    csr.setSubject([
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' }
    ]);

    // **important** – set (empty) attributes before signing
    // otherwise the signature fields are not written out correctly
    csr.setAttributes([]);

    // sign with an explicit hash algorithm (SHA‑256 works fine for 512‑bit keys)
    csr.sign(keys.privateKey, node_forge.md.sha256.create());

    // convert the CSR to ASN.1
    const asn1 = node_forge.pki.certificationRequestToAsn1(csr);

    // ----- test with computeHash = true -----
    const csrFromAsn1WithHash = node_forge.pki.certificationRequestFromAsn1(asn1, true);

    // basic sanity checks
    assert.strictEqual(
      csrFromAsn1WithHash.version,
      csr.version,
      'version should match'
    );
    assert.strictEqual(
      csrFromAsn1WithHash.signatureOid,
      csr.signatureOid,
      'signature OID should match'
    );
    assert.ok(csrFromAsn1WithHash.signature, 'signature should be present');
    assert.ok(csrFromAsn1WithHash.md, 'message digest (md) should be computed when computeHash is true');

    // verify that the subject fields are correctly parsed
    const origAttrs = csr.subject.attributes.map(a => ({ name: a.name, value: a.value }));
    const parsedAttrs = csrFromAsn1WithHash.subject.attributes.map(a => ({ name: a.name, value: a.value }));
    assert.deepStrictEqual(parsedAttrs, origAttrs, 'subject attributes should be identical');

    // verify that the public key matches the original
    assert.strictEqual(
      csrFromAsn1WithHash.publicKey.n.toString(16),
      keys.publicKey.n.toString(16),
      'public key modulus should match'
    );
    assert.strictEqual(
      csrFromAsn1WithHash.publicKey.e.toString(16),
      keys.publicKey.e.toString(16),
      'public key exponent should match'
    );

    // ----- test with computeHash = false -----
    const csrFromAsn1NoHash = node_forge.pki.certificationRequestFromAsn1(asn1, false);
    assert.strictEqual(
      csrFromAsn1NoHash.version,
      csr.version,
      'version should match (no hash)'
    );
    assert.ok(!csrFromAsn1NoHash.md, 'md should NOT be present when computeHash is false');

    done();
  });
});