/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.pki.pbe.getCipherForPBES2', function (done) {
    // -----------------------------------------------------------------
    // OIDs we will use
    // -----------------------------------------------------------------
    const pbes2Oid   = '1.2.840.113549.1.5.13'; // PBES2
    const pbkdf2Oid = '1.2.840.113549.1.5.12'; // PBKDF2
    const aes128CbcOid = '2.16.840.1.101.3.4.1.2'; // AES-128-CBC

    // -----------------------------------------------------------------
    // Fixed salt / IV – makes the test deterministic
    // -----------------------------------------------------------------
    const salt = forge.util.createBuffer('0102030405060708', 'raw');
    const iv   = forge.util.createBuffer('0102030405060708090a0b0c0d0e0f10', 'raw');

    // -----------------------------------------------------------------
    // Build the PBES2‑params ASN.1 structure that getCipherForPBES2 expects.
    // The structure is:
    //   PBES2-params ::= SEQUENCE {
    //     keyDerivationFunc AlgorithmIdentifier {{PBKDF2}},
    //     encryptionScheme   AlgorithmIdentifier {{AES-128-CBC}}
    //   }
    // -----------------------------------------------------------------
    const asn1 = forge.asn1;
    const pbes2Params = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // keyDerivationFunc (PBKDF2)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // algorithm OID = pbkdf2Oid
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(pbkdf2Oid).getBytes()
            ),
            // PBKDF2‑params
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [
                // salt OCTET STRING
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.OCTETSTRING,
                  false,
                  salt.getBytes()
                ),
                // iterationCount INTEGER (use 1 for the test)
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.INTEGER,
                  false,
                  forge.util.hexToBytes('01')
                )
                // Note: keyLength and prf are optional – we omit them.
              ]
            )
          ]
        ),
        // encryptionScheme (AES‑128‑CBC)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // algorithm OID = aes128CbcOid
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(aes128CbcOid).getBytes()
            ),
            // IV OCTET STRING
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OCTETSTRING,
              false,
              iv.getBytes()
            )
          ]
        )
      ]
    );

    // -----------------------------------------------------------------
    // Test data
    // -----------------------------------------------------------------
    const password  = 'testpassword';
    const plaintext = 'Hello, Forge!';

    // -----------------------------------------------------------------
    // Encrypt
    // -----------------------------------------------------------------
    const encryptCipher = forge.pki.pbe.getCipherForPBES2(pbes2Oid, pbes2Params, password);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(forge.util.createBuffer(plaintext, 'utf8'));
    encryptCipher.finish();
    const encrypted = encryptCipher.output.getBytes();

    // -----------------------------------------------------------------
    // Decrypt (new cipher instance, same params/password)
    // -----------------------------------------------------------------
    const decryptCipher = forge.pki.pbe.getCipherForPBES2(pbes2Oid, pbes2Params, password);
    decryptCipher.start({ iv: iv });
    decryptCipher.update(forge.util.createBuffer(encrypted, 'raw'));
    decryptCipher.finish();
    const decrypted = decryptCipher.output.getBytes();

    // -----------------------------------------------------------------
    // Verify
    // -----------------------------------------------------------------
    assert.strictEqual(decrypted, plaintext);
    done();
  });
});