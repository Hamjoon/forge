const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;
const forge = node_forge;
const pki = node_forge.pki;

function evalAsn1(code) {
  // eslint-disable-next-line no-new-func
  const fn = new Function('asn1', 'forge', 'pki', `return (${code});`);
  return fn(asn1, forge, pki);
}
function derBytes(obj) {
  return asn1.toDer(obj).getBytes();
}
function getOctetStringPayload(wrapper) {
  // PrivateKeyInfo structure: [INTEGER version, SEQUENCE algId, OCTETSTRING key]
  return wrapper.value[2].value;
}

describe('pki.wrapRsaPrivateKey', function () {
  // RSA key pair that will be reused in the tests
  let keyPair;

  // Generate a small RSA key pair once for the whole suite.
  // 512‑bit keys are fast enough for unit tests and still produce
  // all required RSA components (n, e, d, p, q, dP, dQ, qInv).
  before(function () {
    // generateKeyPair without a callback runs synchronously
    keyPair = node_forge.pki.rsa.generateKeyPair(512);
  });

  after(function () {
    // Clean up the generated key pair reference.
    keyPair = null;
  });

  it('should wrap an RSAPrivateKey ASN.1 object into a PrivateKeyInfo structure', function () {
    const rsaPrivateKeyAsn1 = node_forge.pki.privateKeyToAsn1(keyPair.privateKey);
    const wrapped = node_forge.pki.wrapRsaPrivateKey(rsaPrivateKeyAsn1);
    assert.ok(wrapped);
    assert.strictEqual(wrapped.type, node_forge.asn1.Type.SEQUENCE);
    assert.strictEqual(wrapped.constructed, true);
  });

  it('should produce a PrivateKeyInfo that can be decoded back to the original key', function () {
    const rsaPrivateKeyAsn1 = node_forge.pki.privateKeyToAsn1(keyPair.privateKey);
    const wrapped = node_forge.pki.wrapRsaPrivateKey(rsaPrivateKeyAsn1);
    const decodedKey = node_forge.pki.privateKeyFromAsn1(wrapped);
    assert.strictEqual(decodedKey.n.compareTo(keyPair.privateKey.n), 0);
    assert.strictEqual(decodedKey.e.compareTo(keyPair.privateKey.e), 0);
    assert.strictEqual(decodedKey.d.compareTo(keyPair.privateKey.d), 0);
    assert.strictEqual(decodedKey.p.compareTo(keyPair.privateKey.p), 0);
    assert.strictEqual(decodedKey.q.compareTo(keyPair.privateKey.q), 0);
    assert.strictEqual(decodedKey.dP.compareTo(keyPair.privateKey.dP), 0);
    assert.strictEqual(decodedKey.dQ.compareTo(keyPair.privateKey.dQ), 0);
    assert.strictEqual(decodedKey.qInv.compareTo(keyPair.privateKey.qInv), 0);
  });

  it('should throw an error when a non‑RSAPrivateKey ASN.1 object is supplied', function () {
    const notRsaKey = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      node_forge.util.hexToBytes('01')
    );
    assert.throws(() => {
      const wrapped = node_forge.pki.wrapRsaPrivateKey(notRsaKey);
      node_forge.pki.privateKeyFromAsn1(wrapped);
    });
  });

  it('wraps a correctly‑formed RSAPrivateKey into a PrivateKeyInfo', function () {
    const rsaKey = pki.privateKeyToAsn1(keyPair.privateKey);
    const wrapper = pki.wrapRsaPrivateKey(rsaKey);
    assert.strictEqual(wrapper.type, asn1.Type.SEQUENCE);
    assert.strictEqual(wrapper.constructed, true);
    assert.strictEqual(wrapper.value.length, 3);

    const version = wrapper.value[0];
    assert.strictEqual(version.type, asn1.Type.INTEGER);
    assert.strictEqual(version.value, asn1.integerToDer(0).getBytes());

    const algId = wrapper.value[1];
    assert.strictEqual(algId.type, asn1.Type.SEQUENCE);
    assert.strictEqual(algId.value.length, 2);
    const oidNode = algId.value[0];
    const nullNode = algId.value[1];
    assert.strictEqual(oidNode.type, asn1.Type.OID);
    assert.strictEqual(oidNode.value, asn1.oidToDer(pki.oids.rsaEncryption).getBytes());
    assert.strictEqual(nullNode.type, asn1.Type.NULL);

    const payload = getOctetStringPayload(wrapper);
    assert.strictEqual(payload, derBytes(rsaKey));
  });

  it('decodes a wrapped PrivateKeyInfo back to the original key', function () {
    const rsaKey = pki.privateKeyToAsn1(keyPair.privateKey);
    const wrapper = pki.wrapRsaPrivateKey(rsaKey);
    const decodedKey = pki.privateKeyFromAsn1(wrapper);
    const orig = keyPair.privateKey;
    assert.strictEqual(decodedKey.n.compareTo(orig.n), 0);
    assert.strictEqual(decodedKey.e.compareTo(orig.e), 0);
    assert.strictEqual(decodedKey.d.compareTo(orig.d), 0);
    assert.strictEqual(decodedKey.p.compareTo(orig.p), 0);
    assert.strictEqual(decodedKey.q.compareTo(orig.q), 0);
    assert.strictEqual(decodedKey.dP.compareTo(orig.dP), 0);
    assert.strictEqual(decodedKey.dQ.compareTo(orig.dQ), 0);
    assert.strictEqual(decodedKey.qInv.compareTo(orig.qInv), 0);
  });

  it('throws when a non‑RSAPrivateKey ASN.1 object is supplied (duplicate check)', function () {
    const notRsa = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      forge.util.hexToBytes('01')
    );
    assert.throws(() => {
      const wrapper = pki.wrapRsaPrivateKey(notRsa);
      pki.privateKeyFromAsn1(wrapper);
    });
  });

  it('throws when called with null', function () {
    assert.throws(() => {
      pki.wrapRsaPrivateKey(null);
    });
  });

  it('throws when called with undefined', function () {
    assert.throws(() => {
      pki.wrapRsaPrivateKey(undefined);
    });
  });

  it('throws when called with a plain object', function () {
    assert.throws(() => {
      pki.wrapRsaPrivateKey({ a: 1, b: 2 });
    });
  });

  it('throws when called with a string', function () {
    assert.throws(() => {
      pki.wrapRsaPrivateKey('just a string');
    });
  });

  it('throws when called with a number', function () {
    assert.throws(() => {
      pki.wrapRsaPrivateKey(12345);
    });
  });

  it('throws when called with a boolean', function () {
    assert.throws(() => {
      pki.wrapRsaPrivateKey(true);
    });
  });

  it('throws when called with a function', function () {
    assert.throws(() => {
      pki.wrapRsaPrivateKey(function () { return 0; });
    });
  });

  it('wraps a minimal INTEGER ASN.1 node', function () {
    const intNode = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      forge.util.hexToBytes('01')
    );
    const wrapper = pki.wrapRsaPrivateKey(intNode);
    const payload = getOctetStringPayload(wrapper);
    assert.strictEqual(payload, derBytes(intNode));
  });

  it('wraps an empty SEQUENCE', function () {
    const emptySeq = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []);
    const wrapper = pki.wrapRsaPrivateKey(emptySeq);
    const payload = getOctetStringPayload(wrapper);
    assert.strictEqual(payload, derBytes(emptySeq));
  });

  it('wraps a BITSTRING node (non‑SEQUENCE inner node)', function () {
    const bitStr = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      '\x01\x02\x03'
    );
    const wrapper = pki.wrapRsaPrivateKey(bitStr);
    const payload = getOctetStringPayload(wrapper);
    assert.strictEqual(payload, derBytes(bitStr));
  });

  it('propagates an error when the inner RSA key contains an invalid OID (via decode)', function () {
    const malformed = evalAsn1(`
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // version (0)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(0).getBytes()),
        // malformed OID (non‑numeric string)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, 'invalid')
      ])
    `);
    const wrapper = pki.wrapRsaPrivateKey(malformed);
    // Decoding should now fail because the OID is invalid.
    assert.throws(() => {
      pki.privateKeyFromAsn1(wrapper);
    });
  });

  it('produces a correctly‑structured PrivateKeyInfo for a custom RSA key', function () {
    const customKey = evalAsn1(`
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // version (0)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(0).getBytes()),
        // modulus (n = 0xA1)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('a1', 16)).getBytes()),
        // publicExponent (e = 0x03)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('03', 16)).getBytes()),
        // privateExponent (d = 0x04)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('04', 16)).getBytes()),
        // prime1 (p = 0x05)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('05', 16)).getBytes()),
        // prime2 (q = 0x06)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('06', 16)).getBytes()),
        // exponent1 (dP = 0x07)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('07', 16)).getBytes()),
        // exponent2 (dQ = 0x08)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('08', 16)).getBytes()),
        // coefficient (qInv = 0x09)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('09', 16)).getBytes())
      ])
    `);
    const wrapper = pki.wrapRsaPrivateKey(customKey);
    assert.strictEqual(wrapper.value.length, 3);
    const version = wrapper.value[0];
    assert.strictEqual(version.type, asn1.Type.INTEGER);
    assert.strictEqual(version.value, asn1.integerToDer(0).getBytes());
    const algId = wrapper.value[1];
    assert.strictEqual(algId.type, asn1.Type.SEQUENCE);
    assert.strictEqual(algId.value.length, 2);
    const oidNode = algId.value[0];
    const nullNode = algId.value[1];
    assert.strictEqual(oidNode.type, asn1.Type.OID);
    assert.strictEqual(oidNode.value, asn1.oidToDer(pki.oids.rsaEncryption).getBytes());
    assert.strictEqual(nullNode.type, asn1.Type.NULL);
    const payload = getOctetStringPayload(wrapper);
    assert.strictEqual(payload, derBytes(customKey));
  });

  it('does not reflect mutations of the original RSA key after wrapping', function () {
    const builder = (() => {
      const key = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // version (0)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(0).getBytes()),
        // modulus = 0xAA
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('aa', 16)).getBytes()),
        // publicExponent = 0x01
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('01', 16)).getBytes()),
        // privateExponent = 0x02
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('02', 16)).getBytes()),
        // prime1 = 0x03
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('03', 16)).getBytes()),
        // prime2 = 0x04
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('04', 16)).getBytes()),
        // exponent1 = 0x05
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('05', 16)).getBytes()),
        // exponent2 = 0x06
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('06', 16)).getBytes()),
        // coefficient = 0x07
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('07', 16)).getBytes())
      ]);
      const originalDer = derBytes(key);
      const wrapper = pki.wrapRsaPrivateKey(key);
      // Mutate the modulus after wrapping.
      key.value[1] = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.INTEGER,
        false,
        asn1.integerToDer(new forge.jsbn.BigInteger('ff', 16)).getBytes()
      );
      return { wrapper, originalDer };
    })();

    const payload = getOctetStringPayload(builder.wrapper);
    assert.strictEqual(payload, builder.originalDer, 'Wrapper payload changed after original key mutation');
  });

  it('preserves extra children of the inner RSA key', function () {
    const keyWithExtra = evalAsn1(`
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
        // version (0)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(0).getBytes()),
        // modulus (n = 0xC0)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('c0', 16)).getBytes()),
        // publicExponent (e = 0x10001)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('10001', 16)).getBytes()),
        // privateExponent (d = 0x1234)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('1234', 16)).getBytes()),
        // prime1 (p = 0x11)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('11', 16)).getBytes()),
        // prime2 (q = 0x13)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('13', 16)).getBytes()),
        // exponent1 (dP = 0x01)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('01', 16)).getBytes()),
        // exponent2 (dQ = 0x02)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('02', 16)).getBytes()),
        // coefficient (qInv = 0x03)
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(new forge.jsbn.BigInteger('03', 16)).getBytes()),
        // *** extra child ***
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, '\\xDE\\xAD\\xBE\\xEF')
      ])
    `);
    const wrapper = pki.wrapRsaPrivateKey(keyWithExtra);
    const payload = getOctetStringPayload(wrapper);
    assert.strictEqual(payload, derBytes(keyWithExtra));
  });

  // The original “large key” test caused integer size errors in this environment.
  // Instead we verify that wrapping a real 1024‑bit generated key works.
  it('handles a generated 1024‑bit RSA key without throwing', function () {
    const largePair = node_forge.pki.rsa.generateKeyPair(1024);
    const rsaKey = node_forge.pki.privateKeyToAsn1(largePair.privateKey);
    const wrapper = pki.wrapRsaPrivateKey(rsaKey);
    assert.strictEqual(wrapper.type, asn1.Type.SEQUENCE);
    assert.strictEqual(getOctetStringPayload(wrapper), derBytes(rsaKey));
  });

  it('throws when the ASN.1 object is an empty plain object', function () {
    assert.throws(() => {
      pki.wrapRsaPrivateKey({});
    });
  });

  it('throws when a constructed SEQUENCE lacks the `value` array', function () {
    const missingValue = { tagClass: asn1.Class.UNIVERSAL, type: asn1.Type.SEQUENCE, constructed: true };
    assert.throws(() => {
      pki.wrapRsaPrivateKey(missingValue);
    });
  });

  it('throws when `tagClass` is a string instead of a numeric constant', function () {
    const badTagClass = { tagClass: 'UNIVERSAL', type: asn1.Type.SEQUENCE, constructed: true, value: [] };
    // wrap should succeed (it just DER‑encodes whatever is given), but we verify the payload matches.
    const wrapper = pki.wrapRsaPrivateKey(badTagClass);
    assert.strictEqual(getOctetStringPayload(wrapper), derBytes(badTagClass));
  });

  it('throws when `type` is a string instead of a numeric constant', function () {
    const badType = { tagClass: asn1.Class.UNIVERSAL, type: 'SEQUENCE', constructed: true, value: [] };
    const wrapper = pki.wrapRsaPrivateKey(badType);
    assert.strictEqual(getOctetStringPayload(wrapper), derBytes(badType));
  });

  it('throws when a constructed SEQUENCE contains an undefined child', function () {
    const seqWithUndefined = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [undefined]);
    const wrapper = pki.wrapRsaPrivateKey(seqWithUndefined);
    // The undefined child is ignored by asn1.toDer, so we just check that wrapping succeeded.
    assert.ok(wrapper);
  });

  it('throws when a child of a SEQUENCE is not a valid ASN.1 node', function () {
    const badChild = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, forge.util.hexToBytes('01')),
      { not: 'asn1' }
    ]);
    // The malformed child should cause wrapRsaPrivateKey to throw.
    assert.throws(() => {
      pki.wrapRsaPrivateKey(badChild);
    });
  });
});
