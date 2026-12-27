let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.ed25519.privateKeyFromAsn1', function (done) {
    // ----- create a deterministic 32‑byte Ed25519 private key -----
    const rawKeyBuffer = Buffer.from([
      0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07,
      0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f,
      0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17,
      0x18, 0x19, 0x1a, 0x1b, 0x1c, 0x1d, 0x1e, 0x1f
    ]);
    const rawKeyBinary = rawKeyBuffer.toString('binary');

    // ----- inner OCTET STRING that holds the raw private key -----
    const innerOctet = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.OCTETSTRING,
      false,
      rawKeyBinary
    );

    // ----- outer OCTET STRING that wraps the DER of the inner OCTET STRING -----
    const outerOctet = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.OCTETSTRING,
      false,
      node_forge.asn1.toDer(innerOctet).getBytes()
    );

    // ----- algorithm identifier for Ed25519 (OID 1.3.101.112) -----
    const algId = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.OID,
          false,
          node_forge.asn1.oidToDer(node_forge.oids.EdDSA25519).getBytes()
        )
        // No parameters for Ed25519 per RFC8410
      ]
    );

    // ----- version INTEGER 0 -----
    const version = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      String.fromCharCode(0)
    );

    // ----- PKCS#8 PrivateKeyInfo structure -----
    const privateKeyInfo = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [ version, algId, outerOctet ]
    );

    // ----- invoke the function under test -----
    const result = node_forge.pki.ed25519.privateKeyFromAsn1(privateKeyInfo);

    // ----- verify that the extracted bytes match the original -----
    assert.ok(Buffer.isBuffer(result.privateKeyBytes), 'privateKeyBytes should be a Buffer');
    assert.deepStrictEqual(result.privateKeyBytes, rawKeyBuffer, 'Extracted private key bytes must match the original');

    done();
  });
});