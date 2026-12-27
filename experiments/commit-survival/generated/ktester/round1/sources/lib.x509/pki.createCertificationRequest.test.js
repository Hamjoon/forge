const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.createCertificationRequest', function () {
  // RSA key pair used for signing CSRs
  let keypair = null;

  // -------------------------------------------------------------------------
  // Lifecycle hooks
  // -------------------------------------------------------------------------
  before(function (done) {
    // generate a small RSA key pair (512‑bit) – sufficient for unit tests and fast
    this.timeout(5000); // allow extra time for key generation
    node_forge.pki.rsa.generateKeyPair(
      {bits: 512, e: 0x10001},
      function (err, kp) {
        if (err) return done(err);
        keypair = kp;
        done();
      }
    );
  });

  beforeEach(function () {
    // nothing to initialise per‑test right now
  });

  afterEach(function () {
    // nothing to clean up per‑test right now
  });

  after(function () {
    // release the key pair reference
    keypair = null;
  });

  // -------------------------------------------------------------------------
  // Tests
  // -------------------------------------------------------------------------
  it('should create an empty CSR with default fields', function () {
    const csr = node_forge.pki.createCertificationRequest();

    // default version is 0x00
    assert.strictEqual(csr.version, 0x00);
    // signature OID and signature are initially null
    assert.strictEqual(csr.signatureOid, null);
    assert.strictEqual(csr.signature, null);
    // subject should be an empty object with helper methods
    assert.ok(csr.subject);
    assert.strictEqual(typeof csr.subject.getField, 'function');
    assert.strictEqual(typeof csr.subject.addField, 'function');
    // no public key yet
    assert.strictEqual(csr.publicKey, null);
  });

  it('should allow setting subject, signing and verifying the CSR', function () {
    const csr = node_forge.pki.createCertificationRequest();

    // set a simple subject (Common Name only)
    const attrs = [{
      name: 'commonName',
      value: 'example.org'
    }];
    csr.setSubject(attrs);

    // assign the generated public key
    csr.publicKey = keypair.publicKey;

    // sign using the private key (default digest is SHA‑1)
    csr.sign(keypair.privateKey);

    // after signing, signatureOid should be set to the SHA‑1 with RSA OID
    const expectedOid = node_forge.pki.oids['sha1WithRSAEncryption'];
    assert.strictEqual(csr.signatureOid, expectedOid);
    assert.ok(csr.signature, 'signature should be populated');

    // verification should succeed using the public key embedded in the CSR
    const verified = csr.verify();
    assert.strictEqual(verified, true, 'CSR signature verification failed');
  });

  it('should round‑trip through PEM encoding preserving subject attributes', function () {
    const csr = node_forge.pki.createCertificationRequest();

    // set a richer subject
    const attrs = [
      {name: 'commonName', value: 'test.example.com'},
      {name: 'countryName', value: 'US'},
      {shortName: 'ST', value: 'California'},
      {shortName: 'L', value: 'San Francisco'},
      {shortName: 'O', value: 'Acme Corp'},
      {shortName: 'OU', value: 'Engineering'}
    ];
    csr.setSubject(attrs);
    csr.publicKey = keypair.publicKey;
    csr.sign(keypair.privateKey);

    // export to PEM
    const pem = node_forge.pki.certificationRequestToPem(csr);
    assert.ok(typeof pem === 'string' && pem.includes('CERTIFICATE REQUEST'));

    // import back from PEM
    const csr2 = node_forge.pki.certificationRequestFromPem(pem, true);
    assert.ok(csr2, 'Failed to parse CSR from PEM');

    // compare subject attributes (order may differ, so compare by type)
    const origAttrs = csr.subject.attributes;
    const parsedAttrs = csr2.subject.attributes;

    // build lookup maps keyed by OID
    const mapByOid = (arr) => {
      const map = {};
      arr.forEach(a => { map[a.type] = a; });
      return map;
    };
    const origMap = mapByOid(origAttrs);
    const parsedMap = mapByOid(parsedAttrs);

    // every original attribute must exist with same value in the parsed CSR
    Object.keys(origMap).forEach(oid => {
      assert.ok(parsedMap[oid], `Missing attribute OID ${oid} after PEM round‑trip`);
      assert.strictEqual(parsedMap[oid].value, origMap[oid].value);
    });
  });

  it('createCertificationRequest_setSubject_missingType', function () {
    const csr = node_forge.pki.createCertificationRequest();
    const attrs = [{ value: 'example' }]; // no type/name/shortName

    assert.throws(
      () => csr.setSubject(attrs),
      (err) => {
        assert.strictEqual(err.message, 'Attribute type not specified.');
        assert.deepStrictEqual(err.attribute, attrs[0]);
        return true;
      },
      'Expected error for missing attribute type when calling setSubject'
    );
  });

  it('createCertificationRequest_setSubject_missingValue', function () {
    const csr = node_forge.pki.createCertificationRequest();
    const attrs = [{ type: '2.5.4.3' }]; // OID for CN, but no value

    assert.throws(
      () => csr.setSubject(attrs),
      (err) => {
        assert.strictEqual(err.message, 'Attribute value not specified.');
        assert.deepStrictEqual(err.attribute, attrs[0]);
        return true;
      },
      'Expected error for missing attribute value when calling setSubject'
    );
  });

  it('createCertificationRequest_setAttributes_missingType', function () {
    const csr = node_forge.pki.createCertificationRequest();
    const attrs = [{ value: 'test' }]; // missing type/name

    assert.throws(
      () => csr.setAttributes(attrs),
      (err) => {
        assert.strictEqual(err.message, 'Attribute type not specified.');
        assert.deepStrictEqual(err.attribute, attrs[0]);
        return true;
      },
      'Expected error for missing attribute type when calling setAttributes'
    );
  });

  it('createCertificationRequest_addAttribute_missingValue', function () {
    const csr = node_forge.pki.createCertificationRequest();
    const attr = { type: '2.5.4.3' }; // OID but no value

    assert.throws(
      () => csr.addAttribute(attr),
      (err) => {
        assert.strictEqual(err.message, 'Attribute value not specified.');
        assert.deepStrictEqual(err.attribute, attr);
        return true;
      },
      'Expected error for missing attribute value when calling addAttribute'
    );
  });

  it('createCertificationRequest_sign_unknownDigest', function () {
    const csr = node_forge.pki.createCertificationRequest();
    // dummy digest object with unknown algorithm
    const bogusMd = {
      algorithm: 'unknownAlgo',
      update: function () {},
      digest: function () { return { getBytes: () => '' }; }
    };

    // use a real private key – the error occurs before the key is used
    assert.throws(
      () => csr.sign(keypair.privateKey, bogusMd),
      (err) => {
        assert.strictEqual(
          err.message,
          // Updated to match the actual message thrown by node-forge
          'Could not compute certification request digest. Unknown message digest algorithm OID.'
        );
        assert.strictEqual(err.algorithm, 'unknownAlgo');
        return true;
      },
      'Expected error for unknown digest algorithm when signing CSR'
    );
  });

  it('createCertificationRequest_verify_withoutSign', function () {
    const csr = node_forge.pki.createCertificationRequest();

    // No call to sign() – verification should fail with unknown OID
    assert.throws(
      () => csr.verify(),
      (err) => {
        assert.strictEqual(
          err.message,
          'Could not compute certification request digest. Unknown signature OID.'
        );
        assert.strictEqual(err.signatureOid, null);
        return true;
      },
      'Expected error when verifying an unsigned CSR'
    );
  });
});
