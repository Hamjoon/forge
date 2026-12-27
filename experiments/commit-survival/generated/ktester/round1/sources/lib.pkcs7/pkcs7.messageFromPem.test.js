const assert = require('assert');
const node_forge = require('node-forge');

describe('pkcs7.messageFromPem', function () {
  // -------------------------------------------------------------------------
  // Helper: create a minimal PKCS#7 SignedData PEM (no signers, no content)
  // -------------------------------------------------------------------------
  function createSignedDataPem() {
    // create an empty SignedData object
    const signed = node_forge.pkcs7.createSignedData();
    // Convert it to PEM – this uses the internal `messageToPem` routine
    return node_forge.pkcs7.messageToPem(signed);
  }

  // -------------------------------------------------------------------------
  // Helper: create a PEM with a wrong header type (e.g. CERTIFICATE)
  // -------------------------------------------------------------------------
  function createWrongHeaderPem() {
    const body = node_forge.util.encodeUtf8('dummy');
    // PEM type other than PKCS7
    return node_forge.pem.encode({
      type: 'CERTIFICATE',
      body: body
    });
  }

  // -------------------------------------------------------------------------
  // Helper: create an encrypted‑type PKCS7 PEM (procType ENCRYPTED)
  // -------------------------------------------------------------------------
  function createEncryptedPem() {
    const body = node_forge.util.encodeUtf8('dummy');
    return node_forge.pem.encode({
      type: 'PKCS7',
      body: body,
      procType: {type: 'ENCRYPTED'}
    });
  }

  before(function () {
    // No global setup required for these tests.
  });

  beforeEach(function () {
    // Nothing to initialise before each test.
  });

  afterEach(function () {
    // No per‑test cleanup needed.
  });

  after(function () {
    // No global teardown required.
  });

  // -------------------------------------------------------------------------
  // Test: successful conversion of a valid PKCS#7 PEM
  // -------------------------------------------------------------------------
  it('should correctly parse a valid PKCS#7 PEM (SignedData)', function () {
    const pem = createSignedDataPem();

    // The function under test should return a PKCS#7 message object.
    const msg = node_forge.pkcs7.messageFromPem(pem);

    // The returned object must be a SignedData instance.
    // Its `type` property should match the OID for signedData.
    const expectedOid = node_forge.pki.oids.signedData;
    assert.strictEqual(msg.type, expectedOid, 'Message type should be signedData OID');
  });

  // -------------------------------------------------------------------------
  // Test: header type mismatch – should throw with `headerType` property
  // -------------------------------------------------------------------------
  it('should throw when PEM header type is not PKCS7', function () {
    const pem = createWrongHeaderPem();

    assert.throws(
      () => node_forge.pkcs7.messageFromPem(pem),
      err => {
        // Verify that the error message matches the implementation and that
        // the custom `headerType` property is present.
        return err instanceof Error &&
               /PEM header type is not "PKCS-7"/.test(err.message) &&
               err.headerType === 'CERTIFICATE';
      },
      'Expected an error indicating wrong PEM header type'
    );
  });

  // -------------------------------------------------------------------------
  // Test: encrypted PEM – should throw a generic error about encryption
  // -------------------------------------------------------------------------
  it('should throw when PEM is encrypted', function () {
    const pem = createEncryptedPem();

    assert.throws(
      () => node_forge.pkcs7.messageFromPem(pem),
      err => err instanceof Error &&
             /PEM is encrypted/.test(err.message),
      'Expected an error indicating the PEM is encrypted'
    );
  });
});
