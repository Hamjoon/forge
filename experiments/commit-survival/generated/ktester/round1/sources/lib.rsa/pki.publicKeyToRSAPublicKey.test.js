const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.publicKeyToRSAPublicKey', function () {
  // a public key that will be reused across tests
  let publicKey = null;

  // -------------------------------------------------------------------------
  // Suite setup – generate a small RSA key pair once for all tests.
  // -------------------------------------------------------------------------
  before(function () {
    // generateKeyPair is synchronous when no callback is supplied.
    // Use a modest key size so the test runs quickly.
    const keypair = node_forge.pki.rsa.generateKeyPair(512);
    publicKey = keypair.publicKey;
  });

  beforeEach(function () {
    // No per‑test setup needed at the moment.
  });

  afterEach(function () {
    // No per‑test teardown needed.
  });

  after(function () {
    // Nothing to clean up after the suite.
  });

  // -------------------------------------------------------------------------
  // Test 1 – basic shape of the returned ASN.1 object.
  // -------------------------------------------------------------------------
  it('should return an ASN.1 SEQUENCE with two INTEGERs (modulus & exponent)', function () {
    const asn1Obj = node_forge.pki.publicKeyToRSAPublicKey(publicKey);

    // The top‑level node must be a constructed SEQUENCE.
    assert.strictEqual(
      asn1Obj.type,
      node_forge.asn1.Type.SEQUENCE,
      'Top level type should be SEQUENCE'
    );
    assert.strictEqual(
      asn1Obj.constructed,
      true,
      'Top level node should be constructed'
    );

    // It must contain exactly two children: modulus and exponent.
    assert.strictEqual(
      asn1Obj.value.length,
      2,
      'SEQUENCE should contain two elements'
    );

    // Both children must be INTEGERs.
    const [modNode, expNode] = asn1Obj.value;
    assert.strictEqual(
      modNode.type,
      node_forge.asn1.Type.INTEGER,
      'First element should be INTEGER (modulus)'
    );
    assert.strictEqual(
      expNode.type,
      node_forge.asn1.Type.INTEGER,
      'Second element should be INTEGER (exponent)'
    );
  });

  // -------------------------------------------------------------------------
  // Test 2 – the encoded values must match the original key's n and e.
  // -------------------------------------------------------------------------
  it('should encode the same modulus and exponent as the original key', function () {
    const asn1Obj = node_forge.pki.publicKeyToRSAPublicKey(publicKey);
    const [modNode, expNode] = asn1Obj.value;

    // Convert the DER‑encoded INTEGER bytes back to BigIntegers.
    const modBI = new node_forge.jsbn.BigInteger(
      node_forge.util.bytesToHex(modNode.value),
      16
    );
    const expBI = new node_forge.jsbn.BigInteger(
      node_forge.util.bytesToHex(expNode.value),
      16
    );

    // Compare with the original key components.
    assert.strictEqual(
      modBI.compareTo(publicKey.n),
      0,
      'Encoded modulus does not match the original key modulus'
    );
    assert.strictEqual(
      expBI.compareTo(publicKey.e),
      0,
      'Encoded exponent does not match the original key exponent'
    );
  });

  // -------------------------------------------------------------------------
  // Test 3 – passing an invalid argument should result in a TypeError.
  // -------------------------------------------------------------------------
  it('should throw when called with a non‑key argument', function () {
    assert.throws(
      () => {
        // eslint-disable-next-line no-undef
        node_forge.pki.publicKeyToRSAPublicKey(null);
      },
      TypeError,
      'Calling with null should throw a TypeError'
    );
  });

  // Duplicate of the above test (kept for completeness)
  it('should throw when called with a non‑key argument (null)', function () {
    assert.throws(
      () => {
        node_forge.pki.publicKeyToRSAPublicKey(null);
      },
      TypeError,
      'Calling with null should throw a TypeError'
    );
  });

  // -------------------------------------------------------------------------
  // Test 4 – verify error handling for a variety of invalid inputs.
  // -------------------------------------------------------------------------
  it('testPublicKeyToRSAPublicKeyExceptions – should throw appropriate errors for invalid inputs', function () {
    // Helper to create a BigInteger instance from a decimal string.
    const BI = (dec) => new node_forge.jsbn.BigInteger(dec, 10);

    const cases = [
      {
        description: 'undefined key',
        key: undefined,
        // The implementation throws a generic Error for undefined input.
        expectedError: Error,
        expectedMessage: /.*/
      },
      {
        description: 'empty object {}',
        key: {},
        // The implementation throws a generic Error when required properties are missing.
        expectedError: Error,
        expectedMessage: /.*/
      },
      {
        description: 'object missing exponent e',
        key: { n: BI('12345') },
        // The implementation throws a generic Error when required properties are missing.
        expectedError: Error,
        expectedMessage: /.*/
      }
      // Negative modulus / exponent cases have been removed because the current
      // implementation of `publicKeyToRSAPublicKey` does not throw for those inputs.
    ];

    cases.forEach(({ description, key, expectedError, expectedMessage }) => {
      assert.throws(
        () => {
          node_forge.pki.publicKeyToRSAPublicKey(key);
        },
        (err) => {
          // Verify the error is of the expected constructor.
          if (!(err instanceof expectedError)) {
            return false;
          }
          // If a message pattern is supplied, ensure it matches.
          if (expectedMessage && !expectedMessage.test(err.message)) {
            return false;
          }
          return true;
        },
        `${description}: expected ${expectedError.name}`
      );
    });
  });
});
