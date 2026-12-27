const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');
const asn1 = forge.asn1;
const p7 = forge.pkcs7;

/**
 * Helper: build a ContentInfo ASN.1 structure.
 * @param {string} oid - The content type OID.
 * @param {Object|Array|null} inner - The inner ASN.1 object that should be placed
 *   inside the explicit [0] wrapper. If `null`, the wrapper is omitted
 *   (used to test missing capture.content). If an empty array, the wrapper
 *   is created but with no value (used to test empty wrapper).
 * @returns {Object} ASN.1 ContentInfo node.
 */
function buildContentInfo(oid, inner) {
  const oidNode = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.OID,
    false,
    asn1.oidToDer(oid).getBytes()
  );

  // If `inner` is null we intentionally omit the explicit [0] wrapper.
  if (inner === null) {
    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [oidNode]
    );
  }

  // Build the explicit [0] wrapper. `inner` may already be an array
  // (e.g., [] for the “empty wrapper” test) or a single ASN.1 object.
  const wrapperValue = Array.isArray(inner) ? inner : [inner];
  const wrapper = asn1.create(
    asn1.Class.CONTEXT_SPECIFIC,
    0,
    true,
    wrapperValue
  );

  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [oidNode, wrapper]
  );
}

describe('pkcs7.messageFromAsn1', function () {
  // No special global setup needed
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  /**
   * Helper: build a minimal SignedData ContentInfo ASN.1 object.
   * The object is produced by the library itself so we know it is valid.
   */
  function getSignedDataAsn1() {
    // create a SignedData message, add some content and sign it
    const signed = node_forge.pkcs7.createSignedData();
    // simple string content (will be UTF‑8 encoded)
    signed.content = node_forge.util.createBuffer('hello world');
    // sign – this also creates the required ContentInfo wrapper
    signed.sign();
    // return the ASN.1 representation
    return signed.toAsn1();
  }

  it('should return a SignedData message when given a SignedData ASN.1 object', function () {
    const asn1Obj = getSignedDataAsn1();

    // invoke the focal function
    const msg = node_forge.pkcs7.messageFromAsn1(asn1Obj);

    // the returned object must be a SignedData message
    assert.ok(msg, 'msg should be truthy');
    assert.strictEqual(
      msg.type,
      node_forge.pki.oids.signedData,
      'msg.type should be the OID for signedData'
    );
    // sanity check – the object should have a `sign` method (as defined in createSignedData)
    assert.strictEqual(
      typeof msg.sign,
      'function',
      'SignedData message should expose a sign() method'
    );
  });

  it('should throw an error for an unsupported ContentType OID', function () {
    const asn1 = node_forge.asn1;
    // Build a ContentInfo with an unknown OID (1.2.3.4)
    const unknownOid = '1.2.3.4';
    const contentInfo = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // ContentType OID
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer(unknownOid).getBytes()
        ),
        // Empty [0] EXPLICIT content (NULL for simplicity)
        asn1.create(
          asn1.Class.CONTEXT_SPECIFIC,
          0,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.NULL,
              false,
              ''
            )
          ]
        )
      ]
    );

    assert.throws(
      () => node_forge.pkcs7.messageFromAsn1(contentInfo),
      err => err instanceof Error && /not \(yet\) supported/.test(err.message),
      'Expected an error indicating unsupported ContentType OID'
    );
  });

  it('should throw a validation error when ASN.1 object is malformed', function () {
    const malformed = { type: 'invalid' }; // not an ASN.1 object
    assert.throws(
      () => p7.messageFromAsn1(malformed),
      err => err instanceof Error && /Cannot read PKCS#7 message/.test(err.message),
      'Expected validation error for malformed ASN.1'
    );
  });

  it('should include an `errors` array on validation failure', function () {
    const malformed = { type: 'invalid' };
    try {
      p7.messageFromAsn1(malformed);
      assert.fail('Expected an exception');
    } catch (e) {
      assert.ok(Array.isArray(e.errors), '`errors` property should be an array');
    }
  });

  it('should reject null input with validation error', function () {
    assert.throws(
      () => p7.messageFromAsn1(null),
      err => err instanceof Error,
      'Null should trigger validation error'
    );
  });

  it('should reject a primitive string input with validation error', function () {
    assert.throws(
      () => p7.messageFromAsn1('just a string'),
      err => err instanceof Error && /Cannot read PKCS[#-]7 message/.test(err.message),
      'String should trigger validation error'
    );
  });

  it('should create an EnvelopedData message when OID matches', function () {
    // Stub createEnvelopedData to capture the argument passed to fromAsn1
    let captured = null;
    p7.createEnvelopedData = function () {
      return {
        type: forge.pki.oids.envelopedData,
        fromAsn1: function (obj) {
          captured = obj;
        }
      };
    };

    // Minimal inner SEQUENCE (empty) to act as the EnvelopedData block
    const innerSeq = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    const contentInfo = buildContentInfo(forge.pki.oids.envelopedData, innerSeq);

    const msg = p7.messageFromAsn1(contentInfo);
    assert.strictEqual(msg.type, forge.pki.oids.envelopedData, 'Returned type should be envelopedData OID');
    assert.strictEqual(captured, innerSeq, 'inner fromAsn1 should receive the captured SEQUENCE');
  });

  it('should create an EncryptedData message when OID matches', function () {
    // Stub createEncryptedData similarly
    let captured = null;
    p7.createEncryptedData = function () {
      return {
        type: forge.pki.oids.encryptedData,
        fromAsn1: function (obj) {
          captured = obj;
        }
      };
    };

    // Minimal EncryptedData block – a SEQUENCE with version = 0
    const innerSeq = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, asn1.integerToDer(0).getBytes())
    ]);
    const contentInfo = buildContentInfo(forge.pki.oids.encryptedData, innerSeq);

    const msg = p7.messageFromAsn1(contentInfo);
    assert.strictEqual(msg.type, forge.pki.oids.encryptedData, 'Returned type should be encryptedData OID');
    assert.strictEqual(captured, innerSeq, 'inner fromAsn1 should receive the captured SEQUENCE');
  });

  it('should propagate errors thrown by inner fromAsn1 (SignedData)', function () {
    const innerSeq = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    const contentInfo = buildContentInfo(forge.pki.oids.signedData, innerSeq);

    // Stub createSignedData to throw from its fromAsn1
    p7.createSignedData = function () {
      return {
        type: forge.pki.oids.signedData,
        fromAsn1: function () {
          throw new Error('inner signedData error');
        }
      };
    };

    assert.throws(
      () => p7.messageFromAsn1(contentInfo),
      err => err.message === 'inner signedData error',
      'Error from inner fromAsn1 should propagate'
    );
  });

  it('should propagate errors thrown by inner fromAsn1 (EnvelopedData)', function () {
    const innerSeq = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    const contentInfo = buildContentInfo(forge.pki.oids.envelopedData, innerSeq);

    p7.createEnvelopedData = function () {
      return {
        type: forge.pki.oids.envelopedData,
        fromAsn1: function () {
          throw new Error('inner envelopedData error');
        }
      };
    };

    assert.throws(
      () => p7.messageFromAsn1(contentInfo),
      err => err.message === 'inner envelopedData error',
      'Error from inner fromAsn1 should propagate'
    );
  });

  it('should propagate errors thrown by inner fromAsn1 (EncryptedData)', function () {
    const innerSeq = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    const contentInfo = buildContentInfo(forge.pki.oids.encryptedData, innerSeq);

    p7.createEncryptedData = function () {
      return {
        type: forge.pki.oids.encryptedData,
        fromAsn1: function () {
          throw new Error('inner encryptedData error');
        }
      };
    };

    assert.throws(
      () => p7.messageFromAsn1(contentInfo),
      err => err.message === 'inner encryptedData error',
      'Error from inner fromAsn1 should propagate'
    );
  });

  it('should throw when the validated ContentInfo has no explicit content (missing capture.content)', function () {
    // Build ContentInfo with only the OID (no [0] wrapper)
    const contentInfo = buildContentInfo(forge.pki.oids.signedData, null);
    assert.throws(
      () => p7.messageFromAsn1(contentInfo),
      err => err instanceof Error,
      'Missing capture.content should result in an error'
    );
  });

  it('should throw when the explicit content wrapper is empty (capture.content.value[0] undefined)', function () {
    // Build ContentInfo with an explicit wrapper that has an empty array
    const contentInfo = buildContentInfo(forge.pki.oids.signedData, []); // inner is empty array -> no value
    assert.throws(
      () => p7.messageFromAsn1(contentInfo),
      err => err instanceof Error,
      'Empty explicit content should cause an error when accessing value[0]'
    );
  });

  it('should throw when capture.content lacks a `value` property', function () {
    // Manually craft an object that will pass validation but lacks `value`.
    const fakeContent = { type: asn1.Type.SEQUENCE, constructed: true, tagClass: asn1.Class.UNIVERSAL };
    const contentInfo = buildContentInfo(forge.pki.oids.signedData, fakeContent);
    assert.throws(
      () => p7.messageFromAsn1(contentInfo),
      err => err instanceof Error,
      'Missing `value` property should cause an error'
    );
  });

  it('should propagate DER‑to‑OID decoding errors', function () {
    // Build a ContentInfo where the OID bytes are malformed.
    const badDer = String.fromCharCode(0xFF, 0xFF); // nonsense bytes
    const contentInfo = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      // malformed OID
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, badDer),
      // explicit empty content to keep validator happy
      asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [])
    ]);

    assert.throws(
      () => p7.messageFromAsn1(contentInfo),
      err => err instanceof Error,
      'Malformed OID DER should cause an error'
    );
  });
});
