const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');
const asn1 = forge.asn1;
const util = forge.util;
const BigInteger = forge.jsbn.BigInteger;

function makeRsaPublicKey(modHex, expHex) {
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [
      // modulus
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.INTEGER,
        false,
        util.hexToBytes(modHex)
      ),
      // exponent
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.INTEGER,
        false,
        util.hexToBytes(expHex)
      )
    ]
  );
}

function makeSpki(innerObj, oidDer) {
  const rsaOidDer = oidDer || asn1.oidToDer(forge.pki.oids.rsaEncryption).getBytes();

  // AlgorithmIdentifier SEQUENCE
  const algId = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [
      // OID
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OID,
        false,
        rsaOidDer
      ),
      // parameters – we use NULL (standard) unless caller supplies something else
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.NULL,
        false,
        ''
      )
    ]
  );

  // BITSTRING that (optionally) contains the inner RSA key
  const bitString = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.BITSTRING,
    false,
    innerObj ? [innerObj] : [] // empty array → capture.rsaPublicKey will be undefined
  );

  // SubjectPublicKeyInfo SEQUENCE
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [algId, bitString]
  );
}

function assertBigIntEqualsHex(bi, expectedHex, message) {
  // Normalise expected – remove any leading zero byte pairs.
  const normExpected = expectedHex.replace(/^0+(?=[0-9a-f])/i, '').toLowerCase() || '0';
  const actual = bi.toString(16).replace(/^0+(?=[0-9a-f])/i, '').toLowerCase() || '0';
  assert.strictEqual(actual, normExpected, message);
}

describe('pki.publicKeyFromAsn1', function () {
  // will hold a generated key pair for reuse in tests
  let keyPair;

  // Helper to create a SubjectPublicKeyInfo ASN.1 object from a public key
  function spkiFromPublicKey(pubKey) {
    return node_forge.pki.publicKeyToAsn1(pubKey);
  }

  // Helper to create a malformed SubjectPublicKeyInfo with a non‑RSA OID
  function malformedSpki(pubKey) {
    // Clone the correct SPKI structure but replace the OID
    const spki = spkiFromPublicKey(pubKey);
    // The OID is located at spki.value[0].value[0]
    const algId = spki.value[0];
    const oidNode = algId.value[0];
    // Use an OID for EC (1.2.840.10045.2.1) which is definitely not RSA
    oidNode.value = node_forge.asn1.oidToDer('1.2.840.10045.2.1').getBytes();
    return spki;
  }

  before(function () {
    // Generate a modest‑size RSA key pair once for all tests.
    // Using a small key keeps the test fast while still exercising the code.
    keyPair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    assert(keyPair && keyPair.publicKey && keyPair.privateKey, 'Key pair generation failed');
  });

  after(function () {
    keyPair = null;
  });

  it('should correctly parse a SubjectPublicKeyInfo ASN.1 structure', function () {
    const spkiAsn1 = spkiFromPublicKey(keyPair.publicKey);
    const parsedKey = node_forge.pki.publicKeyFromAsn1(spkiAsn1);
    assert.strictEqual(parsedKey.n.equals(keyPair.publicKey.n), true, 'Modulus does not match');
    assert.strictEqual(parsedKey.e.equals(keyPair.publicKey.e), true, 'Exponent does not match');
  });

  it('should correctly parse a raw RSAPublicKey ASN.1 structure', function () {
    const rsaPubAsn1 = node_forge.pki.publicKeyToRSAPublicKey(keyPair.publicKey);
    const parsedKey = node_forge.pki.publicKeyFromAsn1(rsaPubAsn1);
    assert.strictEqual(parsedKey.n.equals(keyPair.publicKey.n), true, 'Modulus does not match');
    assert.strictEqual(parsedKey.e.equals(keyPair.publicKey.e), true, 'Exponent does not match');
  });

  it('should throw an error when OID is not RSA', function () {
    const malformed = malformedSpki(keyPair.publicKey);
    assert.throws(() => {
      node_forge.pki.publicKeyFromAsn1(malformed);
    }, err => {
      // The function throws a generic Error with a custom `oid` property
      return err instanceof Error && err.message.includes('Cannot read public key') && err.oid === '1.2.840.10045.2.1';
    });
  });

  it('should throw an error when ASN.1 does not contain an RSAPublicKey', function () {
    const bogus = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.OCTETSTRING,
      false,
      'deadbeef'
    );
    assert.throws(() => {
      node_forge.pki.publicKeyFromAsn1(bogus);
    }, err => err instanceof Error && err.message.includes('Cannot read public key'));
  });

  it('should parse a minimal SubjectPublicKeyInfo (mod=0xC7, exp=0x03)', function () {
    const rsa = makeRsaPublicKey('c7', '03');
    const spki = makeSpki(rsa);
    const parsed = forge.pki.publicKeyFromAsn1(spki);
    assertBigIntEqualsHex(parsed.n, 'c7', 'Modulus mismatch');
    assertBigIntEqualsHex(parsed.e, '03', 'Exponent mismatch');
  });

  it('should throw when SubjectPublicKeyInfo has no inner RSAPublicKey', function () {
    const spki = makeSpki(null); // BITSTRING with empty value array
    assert.throws(() => forge.pki.publicKeyFromAsn1(spki), err => err instanceof Error);
  });

  it('should parse a raw RSAPublicKey (mod=0x00A1, exp=0x010001)', function () {
    const rsa = makeRsaPublicKey('00a1', '010001');
    const parsed = forge.pki.publicKeyFromAsn1(rsa);
    assertBigIntEqualsHex(parsed.n, '00a1', 'Modulus mismatch');
    assertBigIntEqualsHex(parsed.e, '010001', 'Exponent mismatch');
  });

  it('should reject a SubjectPublicKeyInfo with a non‑RSA OID', function () {
    const rsa = makeRsaPublicKey('c7', '03');
    const nonRsaOidDer = asn1.oidToDer('1.2.3.4.5').getBytes(); // arbitrary OID
    const spki = makeSpki(rsa, nonRsaOidDer);
    assert.throws(() => forge.pki.publicKeyFromAsn1(spki), err => {
      return err instanceof Error &&
        err.message.includes('Cannot read public key') &&
        err.oid === '1.2.3.4.5';
    });
  });

  it('should reject an RSAPublicKey missing the exponent field', function () {
    const malformed = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          util.hexToBytes('a1')
        )
        // exponent omitted
      ]
    );
    assert.throws(() => forge.pki.publicKeyFromAsn1(malformed), err => {
      return err instanceof Error && err.message.includes('Cannot read public key');
    });
  });

  it('should reject null input', function () {
    assert.throws(() => forge.pki.publicKeyFromAsn1(null), err => err instanceof Error);
  });

  it('should reject a plain string input', function () {
    assert.throws(() => forge.pki.publicKeyFromAsn1('just a plain string'), err => {
      return err instanceof Error && err.message.includes('Cannot read public key');
    });
  });

  it('should reject SPKI whose BITSTRING contains an OCTETSTRING instead of SEQUENCE', function () {
    const innerOctet = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      util.hexToBytes('deadbeef')
    );
    const spki = makeSpki(innerOctet); // BITSTRING wraps OCTETSTRING
    assert.throws(() => forge.pki.publicKeyFromAsn1(spki), err => err instanceof Error);
  });

  it('should correctly parse a zero‑modulus / zero‑exponent RSAPublicKey', function () {
    const rsa = makeRsaPublicKey('00', '00');
    const parsed = forge.pki.publicKeyFromAsn1(rsa);
    assertBigIntEqualsHex(parsed.n, '00', 'Modulus should be zero');
    assertBigIntEqualsHex(parsed.e, '00', 'Exponent should be zero');
  });

  it('should ignore extra elements after the BITSTRING in SPKI and still parse the key', function () {
    const rsa = makeRsaPublicKey('c7', '03');
    const spki = makeSpki(rsa);
    // Append a stray OCTETSTRING as a third element.
    spki.value.push(
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OCTETSTRING,
        false,
        util.hexToBytes('ff')
      )
    );
    const parsed = forge.pki.publicKeyFromAsn1(spki);
    assertBigIntEqualsHex(parsed.n, 'c7', 'Modulus mismatch after extra element');
    assertBigIntEqualsHex(parsed.e, '03', 'Exponent mismatch after extra element');
  });

  it('should ignore non‑NULL parameters in AlgorithmIdentifier and still parse the key', function () {
    const rsa = makeRsaPublicKey('a5', '11');
    // Build AlgorithmIdentifier with OCTETSTRING parameters instead of NULL.
    const algId = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // OID (RSA)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer(forge.pki.oids.rsaEncryption).getBytes()
        ),
        // non‑NULL parameters (OCTETSTRING 'AB')
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OCTETSTRING,
          false,
          util.hexToBytes('4142') // "AB"
        )
      ]
    );
    const bitString = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      [rsa]
    );
    const spki = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [algId, bitString]
    );

    const parsed = forge.pki.publicKeyFromAsn1(spki);
    assertBigIntEqualsHex(parsed.n, 'a5', 'Modulus mismatch');
    assertBigIntEqualsHex(parsed.e, '11', 'Exponent mismatch');
  });

  it('should strip a leading zero byte from the modulus', function () {
    const rsa = makeRsaPublicKey('00c7', '03'); // leading zero on modulus
    const parsed = forge.pki.publicKeyFromAsn1(rsa);
    assertBigIntEqualsHex(parsed.n, 'c7', 'Leading zero not stripped');
    assertBigIntEqualsHex(parsed.e, '03', 'Exponent mismatch');
  });

  it('should ignore a third INTEGER in RSAPublicKey and still parse the key', function () {
    const extraInt = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      util.hexToBytes('01')
    );
    const rsa = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // modulus
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          util.hexToBytes('a1')
        ),
        // exponent
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          util.hexToBytes('010001')
        ),
        // extra element
        extraInt
      ]
    );
    const parsed = forge.pki.publicKeyFromAsn1(rsa);
    assertBigIntEqualsHex(parsed.n, 'a1', 'Modulus mismatch');
    assertBigIntEqualsHex(parsed.e, '010001', 'Exponent mismatch');
  });

  it('should propagate an error when the captured OID bytes are malformed', function () {
    const rsa = makeRsaPublicKey('c7', '03');
    // Truncate the OID DER to a single byte (invalid)
    const malformedOidDer = '\x06\x01\x2A'; // 0x06 (OID), length 1, value 0x2A
    const spki = makeSpki(rsa, malformedOidDer);
    assert.throws(() => forge.pki.publicKeyFromAsn1(spki), err => err instanceof Error);
  });
});
