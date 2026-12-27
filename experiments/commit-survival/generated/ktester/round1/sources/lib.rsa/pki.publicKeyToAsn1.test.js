const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.publicKeyToAsn1', function () {
  // will hold the generated public key for all tests
  let publicKey;

  // generate a small RSA key pair once for the suite (speed matters in CI)
  before(function () {
    // generateKeyPair without a callback returns the keys synchronously
    const keypair = node_forge.pki.rsa.generateKeyPair(512);
    publicKey = keypair.publicKey;
    // sanity‑check that the key really has the expected fields
    assert(publicKey && publicKey.n && publicKey.e, 'Failed to generate public key');
  });

  it('should return a valid SubjectPublicKeyInfo ASN.1 object', function () {
    // invoke the focal function
    const asn1Obj = node_forge.pki.publicKeyToAsn1(publicKey);

    // basic structural checks
    assert.strictEqual(asn1Obj.type, node_forge.asn1.Type.SEQUENCE);
    assert.strictEqual(asn1Obj.constructed, true);
    assert(Array.isArray(asn1Obj.value));
    assert.strictEqual(asn1Obj.value.length, 2, 'SubjectPublicKeyInfo must have two children');

    // validate against the publicKeyValidator that the library ships with
    const validator = node_forge.pki.rsa.publicKeyValidator;
    const capture = {};
    const errors = [];

    const isValid = node_forge.asn1.validate(asn1Obj, validator, capture, errors);
    assert.ok(isValid, 'ASN.1 object did not validate as SubjectPublicKeyInfo: ' + JSON.stringify(errors));

    // verify that the OID captured is the RSA encryption OID
    const rsaOid = node_forge.pki.oids.rsaEncryption;
    assert.strictEqual(capture.publicKeyOid, rsaOid, 'Incorrect OID for RSA encryption');

    // the validator captures the inner RSAPublicKey ASN.1 as `rsaPublicKey`
    // ensure it exists and contains the expected modulus and exponent
    assert.ok(capture.rsaPublicKey, 'Missing captured RSAPublicKey ASN.1');

    // decode the captured RSAPublicKey to check its fields
    const rsaPubCapture = {};
    const rsaPubErrors = [];
    const rsaPubValidator = node_forge.pki.rsa.publicKeyValidator.value[1].value[0]; // inner RSAPublicKey validator
    const rsaPubValid = node_forge.asn1.validate(capture.rsaPublicKey, rsaPubValidator, rsaPubCapture, rsaPubErrors);
    assert.ok(rsaPubValid, 'Inner RSAPublicKey did not validate: ' + JSON.stringify(rsaPubErrors));

    // compare captured modulus and exponent with the original key values
    const capturedModHex = node_forge.util.createBuffer(capture.publicKeyModulus).toHex();
    const capturedExpHex = node_forge.util.createBuffer(capture.publicKeyExponent).toHex();

    const originalModHex = publicKey.n.toString(16);
    const originalExpHex = publicKey.e.toString(16);

    assert.strictEqual(capturedModHex, originalModHex, 'Modulus mismatch');
    assert.strictEqual(capturedExpHex, originalExpHex, 'Exponent mismatch');
  });

  it('should produce a BITSTRING that wraps the RSAPublicKey', function () {
    const asn1Obj = node_forge.pki.publicKeyToAsn1(publicKey);
    // The second child of SubjectPublicKeyInfo is the BITSTRING
    const bitString = asn1Obj.value[1];
    assert.strictEqual(bitString.type, node_forge.asn1.Type.BITSTRING);
    assert.strictEqual(bitString.constructed, false);

    // The BITSTRING value is an array with a single element: the RSAPublicKey ASN.1
    assert(Array.isArray(bitString.value));
    assert.strictEqual(bitString.value.length, 1, 'BITSTRING should contain exactly one ASN.1 element');

    const innerRsaPub = bitString.value[0];
    // Ensure the inner element is a SEQUENCE (the RSAPublicKey)
    assert.strictEqual(innerRsaPub.type, node_forge.asn1.Type.SEQUENCE);
    assert.strictEqual(innerRsaPub.constructed, true);
  });
});
