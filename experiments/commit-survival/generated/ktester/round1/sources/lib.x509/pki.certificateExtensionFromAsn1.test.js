const assert = require('assert');
const forge = require('node-forge');
const pki = forge.pki;
const asn1 = forge.asn1;
const oids = pki.oids;

describe('pki.certificateExtensionFromAsn1', function () {
  // No global state to set up for these tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  /**
   * Helper that round‑trips an extension object through the ASN.1
   * encoder (`certificateExtensionToAsn1`) and the decoder under test
   * (`certificateExtensionFromAsn1`).
   *
   * @param {Object} extObj – the extension object as defined by forge.
   * @returns {Object} – the parsed extension returned by the function under test.
   */
  function roundTrip(extObj) {
    const asn1Ext = pki.certificateExtensionToAsn1(extObj);
    return pki.certificateExtensionFromAsn1(asn1Ext);
  }

  it('should correctly parse a keyUsage extension', function () {
    const ext = {
      id: oids.keyUsage,
      critical: true,
      digitalSignature: true,
      keyEncipherment: true,
      // other flags left false / undefined
    };
    const parsed = roundTrip(ext);

    // Basic fields
    assert.strictEqual(parsed.id, ext.id);
    assert.strictEqual(parsed.critical, true);
    // Flag fields
    assert.strictEqual(parsed.digitalSignature, true);
    assert.strictEqual(parsed.keyEncipherment, true);
    assert.strictEqual(parsed.nonRepudiation, false);
    assert.strictEqual(parsed.cRLSign, false);
  });

  it('should correctly parse a basicConstraints extension', function () {
    const ext = {
      id: oids.basicConstraints,
      critical: false,
      cA: true,
      pathLenConstraint: 3
    };
    const parsed = roundTrip(ext);

    assert.strictEqual(parsed.id, ext.id);
    assert.strictEqual(parsed.critical, false);
    assert.strictEqual(parsed.cA, true);
    assert.strictEqual(parsed.pathLenConstraint, 3);
  });

  it('should correctly parse an extKeyUsage extension', function () {
    const ext = {
      id: oids.extKeyUsage,
      critical: false,
      serverAuth: true,
      clientAuth: true,
      // a custom OID not in the default map
      '1.2.3.4.5': true
    };
    const parsed = roundTrip(ext);

    assert.strictEqual(parsed.id, ext.id);
    assert.strictEqual(parsed.critical, false);
    assert.strictEqual(parsed.serverAuth, true);
    assert.strictEqual(parsed.clientAuth, true);
    // custom OID should appear as a property with the OID string as key
    assert.strictEqual(parsed['1.2.3.4.5'], true);
  });

  it('should correctly parse a subjectAltName extension', function () {
    const ext = {
      id: oids.subjectAltName,
      critical: false,
      altNames: [
        { type: 2, value: 'example.com' },               // dNSName
        { type: 7, ip: '127.0.0.1' }                     // IPAddress
      ]
    };
    const parsed = roundTrip(ext);

    assert.strictEqual(parsed.id, ext.id);
    assert.strictEqual(parsed.critical, false);
    assert.ok(Array.isArray(parsed.altNames));
    // first alt name (dNSName)
    assert.strictEqual(parsed.altNames[0].type, 2);
    assert.strictEqual(parsed.altNames[0].value, 'example.com');
    // second alt name (IPAddress) – the parser adds the raw `value` as bytes
    // and also the decoded `ip` property
    assert.strictEqual(parsed.altNames[1].type, 7);
    assert.strictEqual(parsed.altNames[1].ip, '127.0.0.1');
  });

  it('should correctly parse a subjectKeyIdentifier extension', function () {
    // generate a tiny RSA key pair (fast, not for production)
    const keypair = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    // compute the SKI using the library helper
    const skiHex = pki.getPublicKeyFingerprint(keypair.publicKey, {
      type: 'RSAPublicKey',
      encoding: 'hex'
    });

    const ext = {
      id: oids.subjectKeyIdentifier,
      critical: false,
      // The encoder will generate the correct value when `name` is provided.
      name: 'subjectKeyIdentifier'
    };

    // Encode then decode – the decoder will fill `subjectKeyIdentifier`
    const parsed = roundTrip(ext);

    assert.strictEqual(parsed.id, ext.id);
    assert.strictEqual(parsed.critical, false);
    // The parsed extension should contain the hex representation of the SKI
    // that matches what we computed above.
    assert.strictEqual(parsed.subjectKeyIdentifier, skiHex);
  });

  it('should preserve unknown (non‑critical) extensions', function () {
    const customOid = '1.2.3.4.5.6.7';
    const rawValue = forge.util.createBuffer('custom data').getBytes();

    const ext = {
      id: customOid,
      critical: false,
      // value may be a raw string; the encoder will treat non‑string values
      // as ASN.1 objects, but a plain string works for this test.
      value: rawValue
    };
    const parsed = roundTrip(ext);

    assert.strictEqual(parsed.id, customOid);
    assert.strictEqual(parsed.critical, false);
    // For unknown extensions the parser just returns the raw OCTET STRING bytes.
    // It does not set a `name` property.
    assert.strictEqual(parsed.name, undefined);
    // The raw value should be identical
    assert.strictEqual(parsed.value, rawValue);
  });
});
