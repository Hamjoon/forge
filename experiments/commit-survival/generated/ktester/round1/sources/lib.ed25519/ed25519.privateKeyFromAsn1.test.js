const assert = require('assert');
const node_forge = require('node-forge');

describe('ed25519.privateKeyFromAsn1', function () {
  const forge = node_forge; // shortcut
  let validAsn1, validKeyBytes;

  /**
   * Helper that builds a PrivateKeyInfo ASN.1 object for Ed25519.
   *
   * @param {string} oid - the algorithm OID to embed.
   * @param {string} keyBytes - raw 32‑byte private key (binary string).
   * @param {Object} [options] - optional tweaks for negative tests.
   * @param {boolean} [options.includePrivateKey=true] - include the privateKey OCTET STRING.
   * @param {string} [options.innerDer] - raw DER bytes to use as the inner OCTET STRING payload.
   * @returns {Object} ASN.1 representation.
   */
  function buildPrivateKeyInfo(oid, keyBytes, options = {}) {
    const {includePrivateKey = true, innerDer} = options;

    // inner OCTET STRING that actually holds the 32‑byte key (or custom payload)
    const innerOctet = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.OCTETSTRING,
      false,
      // If a custom inner DER is supplied, use it directly; otherwise use the key bytes.
      innerDer ? innerDer : keyBytes
    );

    // outer OCTET STRING that wraps the inner one (RFC‑8410 requirement)
    // If a custom inner DER is supplied we must still DER‑encode the OCTET STRING wrapper.
    const outerOctet = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.OCTETSTRING,
      false,
      forge.asn1.toDer(innerOctet).getBytes()
    );

    // AlgorithmIdentifier sequence containing the OID
    const algId = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.OID,
          false,
          forge.asn1.oidToDer(oid).getBytes()
        )
      ]
    );

    // Version INTEGER (always 0)
    const version = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.INTEGER,
      false,
      String.fromCharCode(0)
    );

    // Assemble the PrivateKeyInfo structure.
    // Conditionally include the privateKey OCTET STRING.
    const seqValues = [version, algId];
    if (includePrivateKey) {
      seqValues.push(outerOctet);
    }

    return forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      seqValues
    );
  }

  before(function () {
    // generate a reproducible 32‑byte private key for the whole suite
    validKeyBytes = forge.random.getBytesSync(forge.ed25519.constants.SEED_BYTE_LENGTH);
    // build a correct ASN.1 representation using the Ed25519 OID
    validAsn1 = buildPrivateKeyInfo(forge.oids.EdDSA25519, validKeyBytes);
  });

  it('should correctly extract the 32‑byte private key from a valid ASN.1 structure', function () {
    const result = forge.ed25519.privateKeyFromAsn1(validAsn1);
    assert.ok(result && result.privateKeyBytes, 'Result must contain privateKeyBytes');

    const returned = Buffer.from(result.privateKeyBytes, 'binary');
    const expected = Buffer.from(validKeyBytes, 'binary');

    assert.strictEqual(returned.length, forge.ed25519.constants.SEED_BYTE_LENGTH,
      'Returned key length should be 32 bytes');
    assert.deepStrictEqual(returned, expected, 'Returned key bytes must match the original');
  });

  it('should throw an error when the OID is not Ed25519', function () {
    const wrongOid = '1.2.840.113549.1.1.1'; // RSA encryption OID
    const badAsn1 = buildPrivateKeyInfo(wrongOid, validKeyBytes);
    assert.throws(() => {
      forge.ed25519.privateKeyFromAsn1(badAsn1);
    }, /Invalid OID/);
  });

  it('should throw an error when the ASN.1 structure is malformed', function () {
    const malformed = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      []
    );
    assert.throws(() => {
      forge.ed25519.privateKeyFromAsn1(malformed);
    }, /Invalid Key/);
  });

  it('should throw an error when the PrivateKeyInfo is missing the privateKey OCTET STRING', function () {
    const malformed = buildPrivateKeyInfo(forge.oids.EdDSA25519, validKeyBytes, {
      includePrivateKey: false
    });
    assert.throws(() => {
      forge.ed25519.privateKeyFromAsn1(malformed);
    }, /Invalid Key/);
  });

  it('should return the raw bytes when the inner OCTET STRING payload is an INTEGER DER', function () {
    // Build DER for INTEGER 0
    const intDer = forge.asn1.toDer(
      forge.asn1.create(
        forge.asn1.Class.UNIVERSAL,
        forge.asn1.Type.INTEGER,
        false,
        String.fromCharCode(0)
      )
    ).getBytes();

    const badAsn1 = buildPrivateKeyInfo(forge.oids.EdDSA25519, validKeyBytes, {
      innerDer: intDer
    });

    const result = forge.ed25519.privateKeyFromAsn1(badAsn1);
    const returned = Buffer.from(result.privateKeyBytes, 'binary');
    const expected = Buffer.from(intDer, 'binary');

    assert.deepStrictEqual(returned, expected, 'Returned bytes must match the INTEGER DER payload');
  });

  it('should throw a TypeError when the input is null', function () {
    assert.throws(() => {
      forge.ed25519.privateKeyFromAsn1(null);
    }, TypeError);
  });

  it('should return whatever bytes are present even if length is not 32', function () {
    const shortKey = forge.random.getBytesSync(16); // 16‑byte payload
    const asn1 = buildPrivateKeyInfo(forge.oids.EdDSA25519, shortKey);
    const result = forge.ed25519.privateKeyFromAsn1(asn1);
    const returned = Buffer.from(result.privateKeyBytes, 'binary');
    const expected = Buffer.from(shortKey, 'binary');

    assert.strictEqual(returned.length, 16, 'Returned length should match the inner payload');
    assert.deepStrictEqual(returned, expected, 'Returned bytes must match the 16‑byte payload');
  });

  it('should return the raw bytes when the inner DER is an empty SEQUENCE', function () {
    const emptySeqDer = forge.asn1.toDer(
      forge.asn1.create(
        forge.asn1.Class.UNIVERSAL,
        forge.asn1.Type.SEQUENCE,
        true,
        [] // empty sequence
      )
    ).getBytes();

    const asn1 = buildPrivateKeyInfo(forge.oids.EdDSA25519, validKeyBytes, {
      innerDer: emptySeqDer
    });

    const result = forge.ed25519.privateKeyFromAsn1(asn1);
    const returned = Buffer.from(result.privateKeyBytes, 'binary');
    const expected = Buffer.from(emptySeqDer, 'binary');

    assert.deepStrictEqual(returned, expected, 'Returned bytes must match the empty SEQUENCE DER payload');
  });

  it('should return the raw bytes when the inner DER is a NULL value', function () {
    const nullDer = forge.asn1.toDer(
      forge.asn1.create(
        forge.asn1.Class.UNIVERSAL,
        forge.asn1.Type.NULL,
        false,
        ''
      )
    ).getBytes();

    const asn1 = buildPrivateKeyInfo(forge.oids.EdDSA25519, validKeyBytes, {
      innerDer: nullDer
    });

    const result = forge.ed25519.privateKeyFromAsn1(asn1);
    const returned = Buffer.from(result.privateKeyBytes, 'binary');
    const expected = Buffer.from(nullDer, 'binary');

    assert.deepStrictEqual(returned, expected, 'Returned bytes must match the NULL DER payload');
  });
});
