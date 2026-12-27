const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.privateKeyToAsn1', function () {
  let privateKey; // the original private key generated for the tests
  let asn1Obj;   // the ASN.1 representation produced by privateKeyToAsn1

  // -------------------------------------------------------------------------
  // Helper: compare two forge BigIntegers for equality
  // -------------------------------------------------------------------------
  function assertBigIntEqual(actual, expected, name) {
    assert(
      actual.compareTo(expected) === 0,
      `${name} does not match. Expected ${expected.toString(16)}, got ${actual.toString(16)}`
    );
  }

  // -------------------------------------------------------------------------
  // Set up a deterministic (but still random) RSA key pair once for the suite.
  // Using a small key size keeps the test fast while still exercising all
  // components of the private key (n, e, d, p, q, dP, dQ, qInv).
  // -------------------------------------------------------------------------
  before(function () {
    // generateKeyPair without a callback returns the keys synchronously
    const keyPair = node_forge.pki.rsa.generateKeyPair(512);
    privateKey = keyPair.privateKey;
  });

  // -------------------------------------------------------------------------
  // Convert the private key to ASN.1 before each test so that each test works
  // with a fresh copy (the conversion itself is pure, but this mirrors the
  // typical “given” phase of the original test files).
  // -------------------------------------------------------------------------
  beforeEach(function () {
    asn1Obj = node_forge.pki.privateKeyToAsn1(privateKey);
  });

  // -------------------------------------------------------------------------
  // No per‑test cleanup is required for this pure‑function test.
  // -------------------------------------------------------------------------
  afterEach(function () {});

  after(function () {});

  // -------------------------------------------------------------------------
  // 1. Basic structural checks on the ASN.1 object.
  // -------------------------------------------------------------------------
  it('should return a SEQUENCE ASN.1 object with the correct number of children', function () {
    // The ASN.1 object should be a universal SEQUENCE with 9 children
    // (version + 8 RSA key integers).
    const asn1 = node_forge.asn1;
    // NOTE: In node‑forge the class field is named `tagClass`.
    assert.strictEqual(asn1.Class.UNIVERSAL, asn1Obj.tagClass, 'Class should be UNIVERSAL');
    assert.strictEqual(asn1.Type.SEQUENCE, asn1Obj.type, 'Type should be SEQUENCE');
    assert.strictEqual(true, asn1Obj.constructed, 'Sequence must be constructed');
    assert.strictEqual(9, asn1Obj.value.length, 'Sequence should contain 9 elements');
  });

  // -------------------------------------------------------------------------
  // 2. Round‑trip conversion: ASN.1 → privateKey → ASN.1 should preserve all
  //    components of the key.
  // -------------------------------------------------------------------------
  it('should round‑trip correctly via privateKeyFromAsn1', function () {
    // Convert the ASN.1 back into a private key object
    const roundTripKey = node_forge.pki.privateKeyFromAsn1(asn1Obj);

    // Verify each component matches the original key
    assertBigIntEqual(roundTripKey.n, privateKey.n, 'modulus (n)');
    assertBigIntEqual(roundTripKey.e, privateKey.e, 'public exponent (e)');
    assertBigIntEqual(roundTripKey.d, privateKey.d, 'private exponent (d)');
    assertBigIntEqual(roundTripKey.p, privateKey.p, 'prime1 (p)');
    assertBigIntEqual(roundTripKey.q, privateKey.q, 'prime2 (q)');
    assertBigIntEqual(roundTripKey.dP, privateKey.dP, 'exponent1 (dP)');
    assertBigIntEqual(roundTripKey.dQ, privateKey.dQ, 'exponent2 (dQ)');
    assertBigIntEqual(roundTripKey.qInv, privateKey.qInv, 'coefficient (qInv)');
  });

  // -------------------------------------------------------------------------
  // 3. Ensure the function throws when called with an invalid argument.
  // -------------------------------------------------------------------------
  it('should throw a TypeError when called with a non‑object', function () {
    assert.throws(
      () => node_forge.pki.privateKeyToAsn1(null),
      TypeError,
      'Calling with null should throw a TypeError'
    );
    assert.throws(
      () => node_forge.pki.privateKeyToAsn1({}),
      TypeError,
      'Calling with an empty object should throw a TypeError'
    );
  });
});
