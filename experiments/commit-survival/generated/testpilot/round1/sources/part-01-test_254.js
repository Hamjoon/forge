let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.ed25519.privateKeyFromAsn1', function(done) {
    const forge = node_forge;
    // ---- 1. Prepare a known 32‑byte Ed25519 private key ----
    const hexKey = '0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20';
    const rawKeyBytes = Buffer.from(hexKey, 'hex');

    // ---- 2. Build the ASN.1 PrivateKeyInfo structure ----
    // version = 0
    const version = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.INTEGER,
      false,
      String.fromCharCode(0)
    );

    // algorithm identifier = Ed25519 OID (1.3.101.112)
    const algOid = forge.oids.EdDSA25519; // string OID
    const algOidDer = forge.asn1.oidToDer(algOid).getBytes();
    const algorithmIdentifier = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [
        // OID
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.OID,
          false,
          algOidDer
        )
        // No parameters for Ed25519
      ]
    );

    // privateKey = OCTET STRING wrapping another OCTET STRING with the raw key
    const innerOctet = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.OCTETSTRING,
      false,
      rawKeyBytes.toString('binary')
    );
    const outerOctet = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.OCTETSTRING,
      false,
      forge.asn1.toDer(innerOctet).getBytes()
    );

    // PrivateKeyInfo SEQUENCE
    const privateKeyInfo = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [version, algorithmIdentifier, outerOctet]
    );

    // ---- 3. Invoke the function under test ----
    const result = forge.pki.ed25519.privateKeyFromAsn1(privateKeyInfo);

    // ---- 4. Verify the returned bytes match the original ----
    assert.ok(Buffer.isBuffer(result.privateKeyBytes), 'privateKeyBytes should be a Buffer');
    assert.strictEqual(result.privateKeyBytes.length, 32, 'private key length should be 32 bytes');
    assert.ok(result.privateKeyBytes.equals(rawKeyBytes), 'Returned private key bytes must match the original');

    // ---- 5. Also verify that an invalid OID throws ----
    // Clone the structure and replace OID with something else
    const badAlgOid = forge.oids['rsaEncryption']; // 1.2.840.113549.1.1.1
    const badAlgOidDer = forge.asn1.oidToDer(badAlgOid).getBytes();
    const badAlgorithmIdentifier = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [
        forge.asn1.create(
          forge.asn1.Class.UNIVERSAL,
          forge.asn1.Type.OID,
          false,
          badAlgOidDer
        )
      ]
    );
    const badPrivateKeyInfo = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.SEQUENCE,
      true,
      [version, badAlgorithmIdentifier, outerOctet]
    );

    assert.throws(() => {
      forge.pki.ed25519.privateKeyFromAsn1(badPrivateKeyInfo);
    }, /Invalid OID/, 'Should throw on wrong OID');

    done();
  });
});