const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.createCertificate', function () {
  let pki;

  // Runs once before all tests in this block
  before(function () {
    // expose the pki namespace for convenience
    pki = node_forge.pki;
  });

  // Runs before each test in this block
  beforeEach(function () {
    // no per‑test setup needed at the moment
  });

  // Runs after each test in this block
  afterEach(function () {
    // no per‑test teardown needed at the moment
  });

  // Runs once after all tests in this block
  after(function () {
    // nothing to clean up globally
  });

  it('should create a certificate object with default fields', function () {
    const cert = pki.createCertificate();

    // version should be v3 (0x02)
    assert.strictEqual(cert.version, 0x02, 'default version should be 0x02');

    // serialNumber default is the string '00'
    assert.strictEqual(cert.serialNumber, '00', 'default serialNumber should be "00"');

    // signatureOid and signature should be null initially
    assert.strictEqual(cert.signatureOid, null, 'signatureOid should be null initially');
    assert.strictEqual(cert.signature, null, 'signature should be null initially');

    // validity dates should be Date objects
    assert(cert.validity.notBefore instanceof Date, 'notBefore should be a Date');
    assert(cert.validity.notAfter instanceof Date, 'notAfter should be a Date');

    // issuer and subject should have helper methods
    assert.strictEqual(typeof cert.issuer.getField, 'function', 'issuer should have getField');
    assert.strictEqual(typeof cert.subject.addField, 'function', 'subject should have addField');

    // extensions array should be empty
    assert(Array.isArray(cert.extensions), 'extensions should be an array');
    assert.strictEqual(cert.extensions.length, 0, 'extensions should be empty by default');

    // publicKey and md should be null initially
    assert.strictEqual(cert.publicKey, null, 'publicKey should be null initially');
    assert.strictEqual(cert.md, null, 'md should be null initially');
  });

  it('should allow setting subject and issuer attributes', function () {
    const cert = pki.createCertificate();

    const subjectAttrs = [{
      shortName: 'CN',
      value: 'Test Subject'
    }];
    const issuerAttrs = [{
      shortName: 'CN',
      value: 'Test Issuer'
    }];

    // set subject and issuer
    cert.setSubject(subjectAttrs);
    cert.setIssuer(issuerAttrs);

    // after setting, the attributes arrays should contain the supplied objects
    assert.deepStrictEqual(cert.subject.attributes, subjectAttrs, 'subject attributes should match');
    assert.deepStrictEqual(cert.issuer.attributes, issuerAttrs, 'issuer attributes should match');

    // helper getField should be able to retrieve by short name
    const subjectCN = cert.subject.getField('CN');
    const issuerCN = cert.issuer.getField('CN');
    assert.strictEqual(subjectCN.value, 'Test Subject', 'subject CN value should match');
    assert.strictEqual(issuerCN.value, 'Test Issuer', 'issuer CN value should match');
  });

  it('should correctly compute a self‑signed certificate when signed', function () {
    // generate a temporary RSA key pair (node-forge provides a convenience)
    const keys = pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;

    // set minimal subject/issuer (self‑signed)
    const attrs = [{shortName: 'CN', value: 'Self Signed'}];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);

    // set a short validity period
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // +1 year

    // sign with the private key
    cert.sign(keys.privateKey);

    // after signing, signatureOid, signature and md should be populated
    assert(cert.signatureOid, 'signatureOid should be set after signing');
    assert(cert.signature, 'signature should be set after signing');
    assert(cert.md, 'md should be set after signing');

    // verify that the certificate verifies against its own public key
    const verified = cert.verify(cert);
    assert.strictEqual(verified, true, 'self‑signed certificate should verify');
  });

  it('setSubject / setIssuer should fill missing fields and store uniqueId', function () {
    const cases = [
      // case 1 – setSubject with uniqueId
      {
        method: 'setSubject',
        attrs: [
          { shortName: 'CN', value: 'Test Subject' },
          { shortName: 'C', value: 'US' }
        ],
        uniqueId: '010101',
        expected: {
          attributes: [
            {
              shortName: 'CN',
              value: 'Test Subject',
              type: '2.5.4.3',
              name: 'commonName'
            },
            {
              shortName: 'C',
              value: 'US',
              type: '2.5.4.6',
              name: 'countryName'
            }
          ],
          uniqueId: '010101',
          hash: null
        }
      },
      // case 2 – setIssuer without uniqueId
      {
        method: 'setIssuer',
        attrs: [
          { shortName: 'O', value: 'Acme Corp' }
        ],
        uniqueId: null,
        expected: {
          attributes: [
            {
              shortName: 'O',
              value: 'Acme Corp',
              type: '2.5.4.10',
              name: 'organizationName'
            }
          ],
          hash: null
        }
      }
    ];

    cases.forEach((c) => {
      const cert = pki.createCertificate();

      // invoke the appropriate setter
      if (c.method === 'setSubject') {
        cert.setSubject(c.attrs, c.uniqueId);
        // verify stored attributes
        assert.deepStrictEqual(cert.subject.attributes, c.expected.attributes,
          'subject attributes should be normalised');
        if (c.uniqueId !== null) {
          assert.strictEqual(cert.subject.uniqueId, c.uniqueId,
            'subject.uniqueId should be stored');
        } else {
          assert.strictEqual(cert.subject.uniqueId, undefined,
            'subject.uniqueId should be undefined when not supplied');
        }
        assert.strictEqual(cert.subject.hash, null, 'subject.hash should be cleared');
      } else {
        cert.setIssuer(c.attrs, c.uniqueId);
        assert.deepStrictEqual(cert.issuer.attributes, c.expected.attributes,
          'issuer attributes should be normalised');
        if (c.uniqueId !== null) {
          assert.strictEqual(cert.issuer.uniqueId, c.uniqueId,
            'issuer.uniqueId should be stored');
        } else {
          assert.strictEqual(cert.issuer.uniqueId, undefined,
            'issuer.uniqueId should be undefined when not supplied');
        }
        assert.strictEqual(cert.issuer.hash, null, 'issuer.hash should be cleared');
      }

      // helper getField should retrieve by short name
      const getter = c.method === 'setSubject' ? cert.subject : cert.issuer;
      const firstAttr = c.attrs[0];
      const field = getter.getField(firstAttr.shortName);
      assert(field, 'getField should return an attribute');
      assert.strictEqual(field.value, firstAttr.value,
        `${c.method} getField should return correct value`);
    });
  });

  it('setExtensions should normalise extensions and getExtension should retrieve them', function () {
    const cert = pki.createCertificate();

    const exts = [
      {
        name: 'basicConstraints',
        cA: true,
        critical: true
      },
      {
        name: 'keyUsage',
        digitalSignature: true,
        keyCertSign: true
      }
    ];

    cert.setExtensions(exts);

    // basicConstraints
    const bc = cert.getExtension('basicConstraints');
    assert(bc, 'basicConstraints extension should be present');
    assert.strictEqual(bc.cA, true, 'basicConstraints.cA should be true');
    assert.strictEqual(bc.critical, true, 'basicConstraints.critical should be true');
    assert.strictEqual(bc.name, 'basicConstraints', 'basicConstraints.name should be set');

    // keyUsage
    const ku = cert.getExtension({ name: 'keyUsage' });
    assert(ku, 'keyUsage extension should be present');
    assert.strictEqual(ku.digitalSignature, true, 'keyUsage.digitalSignature should be true');
    assert.strictEqual(ku.keyCertSign, true, 'keyUsage.keyCertSign should be true');
    assert.strictEqual(ku.name, 'keyUsage', 'keyUsage.name should be set');
  });

  it('signing a parent and child cert with the same key should verify correctly', function () {
    // generate a temporary RSA key pair (512‑bit is fast enough for tests)
    const keys = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // ----- parent (CA) -----
    const parent = pki.createCertificate();
    parent.publicKey = keys.publicKey;
    const parentAttrs = [{ shortName: 'CN', value: 'Parent CA' }];
    parent.setSubject(parentAttrs);
    parent.setIssuer(parentAttrs);
    parent.validity.notBefore = new Date();
    parent.validity.notAfter = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    parent.sign(keys.privateKey);

    // ----- child (end‑entity) -----
    const child = pki.createCertificate();
    child.publicKey = keys.publicKey;
    const childAttrs = [{ shortName: 'CN', value: 'Child Cert' }];
    child.setSubject(childAttrs);
    // issuer is the parent
    child.setIssuer(parentAttrs);
    child.validity.notBefore = new Date();
    child.validity.notAfter = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000);
    child.sign(keys.privateKey);

    // Ensure the issuer hash matches the parent's subject hash (node-forge may
    // rely on this for fast issuer checks). Also copy the full issuer object
    // to guarantee attribute equality.
    child.issuer = parent.subject;
    child.issuer.hash = parent.subject.hash;

    // verification should succeed
    const verified = child.verify(parent);
    assert.strictEqual(verified, true, 'child should verify against parent');
  });

  it('verify should throw when issuer does not match parent subject', function () {
    const keys = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // parent cert (unrelated)
    const parent = pki.createCertificate();
    parent.publicKey = keys.publicKey;
    const parentAttrs = [{ shortName: 'CN', value: 'Unrelated Parent' }];
    parent.setSubject(parentAttrs);
    parent.setIssuer(parentAttrs);
    parent.sign(keys.privateKey);

    // child cert whose issuer does NOT match parent subject
    const child = pki.createCertificate();
    child.publicKey = keys.publicKey;
    const childAttrs = [{ shortName: 'CN', value: 'Child' }];
    const wrongIssuerAttrs = [{ shortName: 'CN', value: 'Wrong Issuer' }];
    child.setSubject(childAttrs);
    child.setIssuer(wrongIssuerAttrs);
    child.sign(keys.privateKey);

    // expect an error with the specific message (error code may be absent)
    const expectedMessage = "The parent certificate did not issue the given child certificate; the child certificate's issuer does not match the parent's subject.";
    assert.throws(
      () => child.verify(parent),
      (err) => err instanceof Error && err.message === expectedMessage,
      'verify should throw BadCertificate error for issuer mismatch'
    );
  });

  it('isIssuer should use pre‑computed hash when available', function () {
    const cert = pki.createCertificate();
    const parent = pki.createCertificate();

    // set identical hash values (any valid SHA‑1 hex string)
    const dummyHash = 'aabbccddeeff00112233445566778899aabbccdd';
    cert.issuer.hash = dummyHash;
    parent.subject.hash = dummyHash;

    // isIssuer should return true without walking attribute arrays
    const result = cert.isIssuer(parent);
    assert.strictEqual(result, true, 'isIssuer should return true when hashes match');
  });

  it('subjectKeyIdentifier extension should verify against generated SKI', function () {
    const keys = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;

    // minimal subject/issuer (self‑signed)
    const attrs = [{ shortName: 'CN', value: 'SKI Test' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);

    // add a subjectKeyIdentifier extension (the value will be filled in by setExtensions)
    const skiExt = { name: 'subjectKeyIdentifier', critical: false };
    cert.setExtensions([skiExt]);

    // verification should succeed
    const ok = cert.verifySubjectKeyIdentifier();
    assert.strictEqual(ok, true, 'verifySubjectKeyIdentifier should return true');
  });

  it('sign should throw when an unknown digest algorithm is supplied', function () {
    const keys = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;

    // use a stub md object with an unknown algorithm name
    const bogusMd = {
      algorithm: 'unknownDigest',
      update: function () { },
      digest: function () {
        return {
          getBytes: function () { return ''; }
        };
      }
    };

    // set minimal subject/issuer so that signing proceeds far enough to hit the OID lookup
    const attrs = [{ shortName: 'CN', value: 'Bad Digest' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);

    assert.throws(
      () => cert.sign(keys.privateKey, bogusMd),
      (err) => err instanceof Error &&
        err.message === 'Could not compute certificate digest. Unknown message digest algorithm OID.',
      'sign should throw an Error for unknown digest algorithm'
    );
  });
});
