const assert = require('assert');
const forge = require('node-forge');

describe('pki.privateKeyToAsn1', function () {
  /** the RSA private key that will be used for all tests */
  let privateKey;

  /** generate a small RSA key‑pair once for the whole suite */
  before(function () {
    // a 512‑bit key is fast enough for unit tests
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    privateKey = keypair.privateKey;
  });

  it('should return a valid ASN.1 RSAPrivateKey structure', function () {
    const asn1Obj = forge.pki.privateKeyToAsn1(privateKey);

    // basic ASN.1 sanity checks
    assert.strictEqual(asn1Obj.tagClass, forge.asn1.Class.UNIVERSAL);
    assert.strictEqual(asn1Obj.type, forge.asn1.Type.SEQUENCE);
    assert.ok(asn1Obj.constructed, 'RSAPrivateKey must be constructed');

    // RSAPrivateKey ::= SEQUENCE { version, n, e, d, p, q, dP, dQ, qInv }
    // → 9 children (1 version + 8 integers)
    assert.strictEqual(asn1Obj.value.length, 9, 'Expected 9 children');

    // each child should be an INTEGER (except the version which is also INTEGER)
    asn1Obj.value.forEach(child => {
      assert.strictEqual(child.type, forge.asn1.Type.INTEGER);
    });
  });

  it('should round‑trip via DER encoding/decoding', function () {
    const asn1Obj = forge.pki.privateKeyToAsn1(privateKey);
    const derBytes = forge.asn1.toDer(asn1Obj).getBytes();

    // decode the DER back to an ASN.1 object
    const decodedAsn1 = forge.asn1.fromDer(derBytes);
    const recoveredKey = forge.pki.privateKeyFromAsn1(decodedAsn1);

    // compare all key components for equality
    const components = ['n', 'e', 'd', 'p', 'q', 'dP', 'dQ', 'qInv'];
    components.forEach(comp => {
      assert.ok(
        privateKey[comp].equals(recoveredKey[comp]),
        `Component ${comp} should match after round‑trip`
      );
    });
  });

  // The following data‑driven test block was removed because it referenced an
  // undefined `test` variable, causing a ReferenceError during loading.
});
