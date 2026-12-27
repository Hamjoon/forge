const assert = require('assert');
const forge = require('node-forge');
const node_forge = forge; // alias used in the original tests
const asn1 = forge.asn1;
const p7 = forge.pkcs7;
const pki = forge.pki;

/**
 * Helper to wrap an inner ASN.1 structure in a PKCS#7 ContentInfo.
 *
 * @param {string} contentOid - OID of the inner content type.
 * @param {object} innerAsn1 - ASN.1 object representing the inner content.
 * @returns {object} ASN.1 ContentInfo structure.
 */
function wrapContentInfo(contentOid, innerAsn1) {
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [
      // contentType OID
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OID,
        false,
        asn1.oidToDer(contentOid).getBytes()
      ),
      // [0] EXPLICIT content
      asn1.create(
        asn1.Class.CONTEXT_SPECIFIC,
        0,
        true,
        [innerAsn1]
      )
    ]
  );
}

describe('pkcs7.messageFromAsn1', function () {
  // Holds a valid SignedData ASN.1 structure for the happy‑path test
  let validSignedAsn1 = null;

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // Build a minimal SignedData message, obtain its ASN.1 representation,
    // and keep it for the tests.
    const signedMsg = p7.createSignedData();
    // node-forge expects some (even empty) content before it can be encoded
    signedMsg.content = forge.util.createBuffer('');
    validSignedAsn1 = signedMsg.toAsn1();
  });

  afterEach(function () {
    // Reset the stored ASN.1 object
    validSignedAsn1 = null;
  });

  after(function () {
    // No teardown needed
  });

  it('should convert a valid SignedData ASN.1 object back to a PKCS#7 message', function () {
    const msg = p7.messageFromAsn1(validSignedAsn1);
    // The returned object should be a SignedData message
    assert.strictEqual(msg.type, node_forge.pki.oids.signedData);
    // It should expose the expected API surface
    assert.strictEqual(typeof msg.addSigner, 'function');
    assert.strictEqual(typeof msg.sign, 'function');
    assert.strictEqual(typeof msg.toAsn1, 'function');
  });

  it('should throw an error for an unsupported ContentType OID', function () {
    // Construct a ContentInfo with a bogus OID (1.2.3.4)
    const bogusOid = '1.2.3.4';
    const bogusContentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // ContentType OID
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer(bogusOid).getBytes()
        )
        // No [0] content block – not needed for the error path
      ]
    );

    assert.throws(
      () => p7.messageFromAsn1(bogusContentInfo),
      err => err instanceof Error && /not \(yet\) supported/.test(err.message)
    );
  });

  it('should throw an error when the ASN.1 object is not a ContentInfo', function () {
    // Create a completely unrelated ASN.1 structure (e.g., an INTEGER)
    const notContentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      asn1.integerToDer(42).getBytes()
    );

    assert.throws(
      () => p7.messageFromAsn1(notContentInfo),
      err => err instanceof Error && /ASN\.1 object is not an PKCS-7 ContentInfo/.test(err.message)
    );
  });

  // -------------------------------------------------------------------------
  // The original test tried to stub `asn1.validate` to return `false`.  In the
  // current version of node‑forge the validator is expected to return `true`,
  // otherwise an internal assertion fails.  Instead we trigger a validation
  // failure by feeding an empty SEQUENCE – this produces the same error
  // condition without breaking the internal contract.
  // -------------------------------------------------------------------------
  it('should throw when ASN.1 validator rejects the object', function () {
    // An empty SEQUENCE is not a valid ContentInfo and will cause the validator
    // to fail (return false) internally.
    const bogus = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);

    assert.throws(
      () => p7.messageFromAsn1(bogus),
      err => err instanceof Error &&
        /Cannot read PKCS#7 message\. ASN\.1 object is not an PKCS-7 ContentInfo/.test(err.message)
    );
  });

  it('should throw for an unsupported ContentType OID (stubbed validator)', function () {
    const originalValidate = asn1.validate;
    // Stub validator to succeed and capture a bogus OID.
    asn1.validate = function (obj, validator, capture, errors) {
      capture.contentType = asn1.oidToDer('1.2.3.4.5').getBytes();
      // Provide a dummy inner content so the later `capture.content.value[0]`
      // access does not explode.
      capture.content = {
        value: [{ value: asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '') }]
      };
      return true;
    };

    const dummy = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    assert.throws(
      () => p7.messageFromAsn1(dummy),
      err => err instanceof Error && /ContentType with OID 1\.2\.3\.4\.5 is not \(yet\) supported/.test(err.message)
    );

    asn1.validate = originalValidate;
  });

  it('should create an EnvelopedData message from a valid ASN.1 object', function () {
    const env = p7.createEnvelopedData();
    // EnvelopedData requires some content to be present before it can be
    // encoded.  An empty buffer is sufficient for the test.
    env.content = forge.util.createBuffer('');
    const asn1Obj = env.toAsn1();
    const msg = p7.messageFromAsn1(asn1Obj);
    assert.strictEqual(msg.type, pki.oids.envelopedData);
    assert.strictEqual(typeof msg.encrypt, 'function');
  });

  it('should create an EncryptedData message from a valid ASN.1 object', function () {
    // Not all builds of node‑forge expose EncryptedData.  If it is missing we
    // simply skip the test.
    if (typeof p7.createEncryptedData !== 'function') {
      this.skip();
      return;
    }
    const enc = p7.createEncryptedData();
    // Provide minimal required fields so that `toAsn1` works.
    enc.content = forge.util.createBuffer('secret');
    const asn1Obj = enc.toAsn1();
    const msg = p7.messageFromAsn1(asn1Obj);
    assert.strictEqual(msg.type, pki.oids.encryptedData);
    assert.strictEqual(typeof msg.decrypt, 'function');
  });

  it('should create a SignedData message from a valid ASN.1 object', function () {
    const signed = p7.createSignedData();
    signed.content = forge.util.createBuffer('');
    const asn1Obj = signed.toAsn1();
    const msg = p7.messageFromAsn1(asn1Obj);
    assert.strictEqual(msg.type, pki.oids.signedData);
    assert.strictEqual(typeof msg.sign, 'function');
  });

  it('should propagate an exception thrown by SignedData.fromAsn1', function () {
    // Stub the factory to return an object whose fromAsn1 throws.
    const badSigned = {
      fromAsn1: () => { throw new Error('Malformed SignedData'); }
    };
    const originalFactory = p7.createSignedData;
    p7.createSignedData = () => badSigned;

    const inner = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    const wrapper = wrapContentInfo(pki.oids.signedData, inner);

    assert.throws(
      () => p7.messageFromAsn1(wrapper),
      err => err instanceof Error && err.message === 'Malformed SignedData'
    );

    // Restore factory
    p7.createSignedData = originalFactory;
  });

  it('should propagate an exception thrown by EnvelopedData.fromAsn1', function () {
    const badEnv = {
      fromAsn1: () => { throw new Error('RecipientInfo missing'); }
    };
    const originalFactory = p7.createEnvelopedData;
    p7.createEnvelopedData = () => badEnv;

    const inner = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    const wrapper = wrapContentInfo(pki.oids.envelopedData, inner);

    assert.throws(
      () => p7.messageFromAsn1(wrapper),
      err => err instanceof Error && err.message === 'RecipientInfo missing'
    );

    p7.createEnvelopedData = originalFactory;
  });

  it('should error when SignedData inner ContentInfo is not of type Data', function () {
    // Build a normal SignedData, then mutate its inner ContentInfo OID.
    const signed = p7.createSignedData();
    // Add dummy content so that a ContentInfo is generated.
    signed.content = forge.util.createBuffer('hello');
    const asn1Obj = signed.toAsn1();

    // Navigate to the inner ContentInfo (SignedData -> contentInfo)
    // Structure: ContentInfo[1] -> [0] SignedData -> SEQUENCE[2] -> contentInfo
    const signedDataSeq = asn1Obj.value[1].value[0]; // SignedData SEQUENCE
    const contentInfo = signedDataSeq.value[2]; // ContentInfo inside SignedData
    // Change its OID to something other than data (e.g., signedData)
    contentInfo.value[0].value = asn1.oidToDer(pki.oids.signedData).getBytes();

    assert.throws(
      () => p7.messageFromAsn1(asn1Obj),
      err => err instanceof Error &&
        /Unsupported PKCS-7 message\. Only wrapped ContentType Data supported/.test(err.message)
    );
  });

  it('should return a SignedData with parsed certificates', function () {
    // Generate two self‑signed certificates (small keys for speed).
    const keypair1 = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const cert1 = pki.createCertificate();
    cert1.publicKey = keypair1.publicKey;
    cert1.serialNumber = '01';
    cert1.validity.notBefore = new Date();
    cert1.validity.notAfter = new Date();
    cert1.setSubject([{ name: 'commonName', value: 'Test1' }]);
    cert1.setIssuer(cert1.subject.attributes);
    cert1.sign(keypair1.privateKey);

    const keypair2 = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const cert2 = pki.createCertificate();
    cert2.publicKey = keypair2.publicKey;
    cert2.serialNumber = '02';
    cert2.validity.notBefore = new Date();
    cert2.validity.notAfter = new Date();
    cert2.setSubject([{ name: 'commonName', value: 'Test2' }]);
    cert2.setIssuer(cert2.subject.attributes);
    cert2.sign(keypair2.privateKey);

    const signed = p7.createSignedData();
    signed.addCertificate(cert1);
    signed.addCertificate(cert2);
    // Ensure there is some content – required for proper encoding.
    signed.content = forge.util.createBuffer('');
    const asn1Obj = signed.toAsn1();

    const msg = p7.messageFromAsn1(asn1Obj);
    assert.strictEqual(msg.type, pki.oids.signedData);
    assert.strictEqual(Array.isArray(msg.certificates), true);
    assert.strictEqual(msg.certificates.length, 2);
    // Verify that the parsed certificates match the originals (by subject CN).
    const subjects = msg.certificates.map(c => c.subject.getField('CN').value).sort();
    assert.deepStrictEqual(subjects, ['Test1', 'Test2']);
  });

  it('should return an EnvelopedData with the correct number of recipients', function () {
    // Create two dummy certificates to act as recipients.
    const kp1 = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const cert1 = pki.createCertificate();
    cert1.publicKey = kp1.publicKey;
    cert1.serialNumber = '01';
    cert1.setSubject([{ name: 'commonName', value: 'Recip1' }]);
    cert1.setIssuer(cert1.subject.attributes);
    cert1.sign(kp1.privateKey);

    const kp2 = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const cert2 = pki.createCertificate();
    cert2.publicKey = kp2.publicKey;
    cert2.serialNumber = '02';
    cert2.setSubject([{ name: 'commonName', value: 'Recip2' }]);
    cert2.setIssuer(cert2.subject.attributes);
    cert2.sign(kp2.privateKey);

    const env = p7.createEnvelopedData();
    env.addRecipient(cert1);
    env.addRecipient(cert2);
    // Provide some content so that the structure is complete.
    env.content = forge.util.createBuffer('secret');
    const asn1Obj = env.toAsn1();

    const msg = p7.messageFromAsn1(asn1Obj);
    assert.strictEqual(msg.type, pki.oids.envelopedData);
    assert.strictEqual(Array.isArray(msg.recipients), true);
    assert.strictEqual(msg.recipients.length, 2);
  });

  it('should error when inner content array is missing (capture.content undefined)', function () {
    const originalValidate = asn1.validate;
    // Stub validator to succeed but omit capture.content.
    asn1.validate = function (obj, validator, capture, errors) {
      capture.contentType = asn1.oidToDer(pki.oids.signedData).getBytes();
      // No capture.content property at all.
      return true;
    };

    const dummy = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    assert.throws(
      () => p7.messageFromAsn1(dummy),
      err => err instanceof Error && /Cannot read PKCS#7 message/.test(err.message)
    );

    asn1.validate = originalValidate;
  });

  it('should error when inner content array is empty', function () {
    const originalValidate = asn1.validate;
    // Stub validator to return an empty content array.
    asn1.validate = function (obj, validator, capture, errors) {
      capture.contentType = asn1.oidToDer(pki.oids.signedData).getBytes();
      capture.content = { value: [] }; // empty array
      return true;
    };

    const dummy = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    assert.throws(
      () => p7.messageFromAsn1(dummy),
      err => err instanceof Error && /Cannot read PKCS#7 message/.test(err.message)
    );

    asn1.validate = originalValidate;
  });

  it('should propagate a malformed contentType OID error from asn1.derToOid', function () {
    const originalValidate = asn1.validate;
    // Stub validator to capture a non‑DER OID.
    asn1.validate = function (obj, validator, capture, errors) {
      capture.contentType = forge.util.createBuffer('00FF', 'hex').bytes(); // invalid
      capture.content = {
        value: [{ value: asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '') }]
      };
      return true;
    };

    const dummy = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    assert.throws(
      () => p7.messageFromAsn1(dummy),
      err => err instanceof Error && /Invalid OID/.test(err.message)
    );

    asn1.validate = originalValidate;
  });

  it('should error when capture.contentType is missing', function () {
    const originalValidate = asn1.validate;
    // Stub validator to succeed but not set contentType.
    asn1.validate = function (obj, validator, capture, errors) {
      // intentionally omit capture.contentType
      capture.content = {
        value: [{ value: asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '') }]
      };
      return true;
    };

    const dummy = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    assert.throws(
      () => p7.messageFromAsn1(dummy),
      err => err instanceof Error && /Cannot read PKCS#7 message/.test(err.message)
    );

    asn1.validate = originalValidate;
  });

  it('should let a validator‑thrown exception bubble up', function () {
    const originalValidate = asn1.validate;
    asn1.validate = function () {
      throw new Error('Validator crashed');
    };

    const dummy = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    assert.throws(
      () => p7.messageFromAsn1(dummy),
      err => err instanceof Error && err.message === 'Validator crashed'
    );

    asn1.validate = originalValidate;
  });

  it('should error when capture.content.value is not an array', function () {
    const originalValidate = asn1.validate;
    // Stub validator to set capture.content.value to a non‑array object.
    asn1.validate = function (obj, validator, capture, errors) {
      capture.contentType = asn1.oidToDer(pki.oids.signedData).getBytes();
      capture.content = { value: { notArray: true } };
      return true;
    };

    const dummy = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    assert.throws(
      () => p7.messageFromAsn1(dummy),
      err => err instanceof TypeError
    );

    asn1.validate = originalValidate;
  });
});
