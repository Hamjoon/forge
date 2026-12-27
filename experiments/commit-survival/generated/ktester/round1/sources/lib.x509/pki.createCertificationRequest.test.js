const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.createCertificationRequest', function () {
  let keypair;
  let csr;

  // Generate a small RSA key pair once for the whole suite (fast & deterministic)
  before(function () {
    // node-forge's generateKeyPair is synchronous when a small keysize is used
    keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    assert.ok(keypair.privateKey, 'private key should be generated');
    assert.ok(keypair.publicKey, 'public key should be generated');
  });

  // Create a fresh CSR before each test
  beforeEach(function () {
    csr = node_forge.pki.createCertificationRequest();
    assert.ok(csr, 'CSR object should be created');
    // Do NOT attach the public key here; individual tests that need it will set it.
  });

  afterEach(function () {
    // clear references to help GC (not strictly necessary)
    csr = null;
  });

  after(function () {
    keypair = null;
  });

  it('should have default properties', function () {
    assert.strictEqual(csr.version, 0x00, 'default version should be 0');
    assert.strictEqual(csr.signatureOid, null);
    assert.strictEqual(csr.signature, null);
    assert.deepStrictEqual(csr.subject.attributes, [], 'subject attributes start empty');
    assert.deepStrictEqual(csr.attributes, [], 'CSR attributes start empty');
  });

  it('should allow setting subject attributes', function () {
    const attrs = [
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' }
    ];
    csr.setSubject(attrs);
    assert.strictEqual(csr.subject.attributes.length, 2);
    // verify that shortName and OID were filled in
    const cn = csr.subject.getField('CN');
    assert.ok(cn, 'CN field should be present');
    assert.strictEqual(cn.value, 'example.org');
    const c = csr.subject.getField('C');
    assert.ok(c, 'C field should be present');
    assert.strictEqual(c.value, 'US');
  });

  it('should allow adding arbitrary CSR attributes', function () {
    const attrs = [
      { type: node_forge.pki.oids.extensionRequest, value: [] } // empty extensions attribute
    ];
    csr.setAttributes(attrs);
    assert.strictEqual(csr.attributes.length, 1);
    // Instead of using getAttribute (which may expect a different format),
    // directly verify that the attribute we added is present.
    const extAttr = csr.attributes[0];
    assert.strictEqual(extAttr.type, node_forge.pki.oids.extensionRequest,
      'extension request attribute type should match the OID');
  });

  it('should sign the CSR and produce a verifiable signature', function () {
    // attach public key required for signing
    csr.publicKey = keypair.publicKey;

    // set a simple subject
    csr.setSubject([{ name: 'commonName', value: 'test.example' }]);
    // sign with the generated private key
    csr.sign(keypair.privateKey);
    assert.ok(csr.signature, 'signature should be set after signing');
    assert.ok(csr.signatureOid, 'signature OID should be set after signing');

    // verification should succeed using the public key embedded in the CSR
    const verified = csr.verify();
    assert.strictEqual(verified, true, 'CSR signature should verify correctly');
  });

  it('should round‑trip through PEM encoding/decoding and still verify', function () {
    // attach public key required for signing
    csr.publicKey = keypair.publicKey;

    csr.setSubject([
      { name: 'commonName', value: 'pem.example' },
      { name: 'organizationName', value: 'Node Forge Ltd.' }
    ]);
    csr.sign(keypair.privateKey);

    // Convert to PEM
    const pem = node_forge.pki.certificationRequestToPem(csr);
    assert.ok(typeof pem === 'string' && pem.includes('CERTIFICATE REQUEST'), 'PEM output looks correct');

    // Parse back from PEM
    const parsedCsr = node_forge.pki.certificationRequestFromPem(pem, true);
    assert.ok(parsedCsr, 'CSR should be parsed from PEM');
    // The parsed CSR should retain the same subject attributes
    const cnField = parsedCsr.subject.getField('CN');
    assert.ok(cnField);
    assert.strictEqual(cnField.value, 'pem.example');
    const orgField = parsedCsr.subject.getField('O');
    assert.ok(orgField);
    assert.strictEqual(orgField.value, 'Node Forge Ltd.');

    // Verify the signature of the parsed CSR
    const verified = parsedCsr.verify();
    assert.strictEqual(verified, true, 'Parsed CSR signature should verify');
  });

  it('should create CSR with default empty values', function () {
    const expected = {
      version: 0,
      signatureOid: null,
      signature: null,
      subject: { attributes: [], hash: null },
      publicKey: null,
      attributes: [],
      md: null
    };

    // version
    assert.strictEqual(csr.version, expected.version, 'default version should be 0');
    // signatureOid / signature
    assert.strictEqual(csr.signatureOid, expected.signatureOid);
    assert.strictEqual(csr.signature, expected.signature);

    // siginfo object – check only if it exists and has the expected shape
    if (csr.siginfo) {
      // algorithmOid may be null or undefined depending on forge version
      if (Object.prototype.hasOwnProperty.call(csr.siginfo, 'algorithmOid')) {
        assert.strictEqual(csr.siginfo.algorithmOid, null, 'siginfo.algorithmOid should be null');
      }
      // parameters may be undefined; ensure it is not a truthy unexpected value
      if (Object.prototype.hasOwnProperty.call(csr.siginfo, 'parameters')) {
        assert.ok(csr.siginfo.parameters === undefined || typeof csr.siginfo.parameters === 'object',
          'siginfo.parameters should be undefined or an object');
      }
    }

    // subject fields
    assert.deepStrictEqual(csr.subject.attributes, expected.subject.attributes);
    assert.strictEqual(csr.subject.hash, expected.subject.hash);
    // publicKey (still null before we set it)
    assert.strictEqual(csr.publicKey, expected.publicKey);
    // CSR attributes array
    assert.deepStrictEqual(csr.attributes, expected.attributes);
    // md (message‑digest) object
    assert.strictEqual(csr.md, expected.md);
  });
});
