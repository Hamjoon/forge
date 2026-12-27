const assert = require('assert');
const node_forge = require('node-forge');

const forge = node_forge;
const asn1 = forge.asn1;
const oids = forge.pki.oids;

const pki = forge.pki;

describe('pki.certificateExtensionsFromAsn1', function () {
  // Hooks are kept for future extensions; they are currently no‑ops.
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should correctly parse keyUsage, basicConstraints and subjectAltName extensions', function () {
    // ----- keyUsage extension (digitalSignature + keyEncipherment) -----
    const keyUsageExt = {
      id: oids.keyUsage,
      critical: false,
      digitalSignature: true,
      keyEncipherment: true
    };
    const keyUsageAsn1 = forge.pki.certificateExtensionToAsn1(keyUsageExt);

    // ----- basicConstraints extension (cA = true, pathLenConstraint = 2) -----
    const basicConstraintsExt = {
      id: oids.basicConstraints,
      critical: false,
      cA: true,
      pathLenConstraint: 2
    };
    const basicConstraintsAsn1 = forge.pki.certificateExtensionToAsn1(basicConstraintsExt);

    // ----- subjectAltName extension (DNS + IP) -----
    const altNames = [
      { type: 2, value: 'example.com' },               // dNSName
      { type: 7, value: '', ip: '192.168.0.1' }        // IPAddress
    ];
    const subjectAltNameExt = {
      id: oids.subjectAltName,
      critical: false,
      altNames: altNames
    };
    const subjectAltNameAsn1 = forge.pki.certificateExtensionToAsn1(subjectAltNameExt);

    // Build the ASN.1 structure that mimics the captured extensions:
    //   [3] EXPLICIT Extensions ::= SEQUENCE OF Extension
    //   The validator captures it as a context‑specific container whose
    //   value is an array containing a single SEQUENCE of extensions.
    const extensionsSeq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [keyUsageAsn1, basicConstraintsAsn1, subjectAltNameAsn1]
    );

    const capturedExts = asn1.create(
      asn1.Class.CONTEXT_SPECIFIC,
      3,
      true,
      [] // value will hold the SEQUENCE of extensions
    );
    capturedExts.value.push(extensionsSeq);

    // Invoke the function under test
    const parsed = forge.pki.certificateExtensionsFromAsn1(capturedExts);

    // ----- Assertions -----
    assert.strictEqual(parsed.length, 3, 'Should parse three extensions');

    // keyUsage
    const parsedKU = parsed.find(e => e.id === oids.keyUsage);
    assert.ok(parsedKU, 'keyUsage extension should be present');
    assert.strictEqual(parsedKU.digitalSignature, true, 'digitalSignature flag');
    assert.strictEqual(parsedKU.keyEncipherment, true, 'keyEncipherment flag');
    // other flags default to false
    assert.strictEqual(parsedKU.nonRepudiation, false);
    assert.strictEqual(parsedKU.keyCertSign, false);
    assert.strictEqual(parsedKU.cRLSign, false);
    assert.strictEqual(parsedKU.encipherOnly, false);
    assert.strictEqual(parsedKU.decipherOnly, false);

    // basicConstraints
    const parsedBC = parsed.find(e => e.id === oids.basicConstraints);
    assert.ok(parsedBC, 'basicConstraints extension should be present');
    assert.strictEqual(parsedBC.cA, true, 'cA flag should be true');
    assert.strictEqual(parsedBC.pathLenConstraint, 2, 'pathLenConstraint should be 2');

    // subjectAltName
    const parsedSAN = parsed.find(e => e.id === oids.subjectAltName);
    assert.ok(parsedSAN, 'subjectAltName extension should be present');
    assert.ok(Array.isArray(parsedSAN.altNames), 'altNames should be an array');
    // DNS name
    const dnsAlt = parsedSAN.altNames.find(a => a.type === 2);
    assert.ok(dnsAlt, 'DNS altName should be present');
    assert.strictEqual(dnsAlt.value, 'example.com');
    // IP address
    const ipAlt = parsedSAN.altNames.find(a => a.type === 7);
    assert.ok(ipAlt, 'IP altName should be present');
    assert.strictEqual(ipAlt.ip, '192.168.0.1');
  });
});
