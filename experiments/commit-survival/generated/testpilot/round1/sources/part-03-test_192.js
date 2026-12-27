let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.pbe.getCipherForPKCS12PBE', function(done) {
    try {
      // Parameters
      const password = 'testpassword';
      const saltBytes = node_forge.util.hexToBytes('a1b2c3d4e5f6a7b8');
      const salt = node_forge.util.createBuffer(saltBytes, 'raw');
      const iterationCount = 1000;

      // Encode iterationCount as a big‑endian INTEGER (0x03E8)
      const iterationBytes = node_forge.util.hexToBytes('03e8');

      // Build ASN.1 PKCS#12 PBE params: SEQUENCE { OCTET STRING salt, INTEGER iterations }
      const asn1 = node_forge.asn1;
      const params = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          // salt OCTET STRING
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.OCTETSTRING,
            false,
            saltBytes
          ),
          // iteration INTEGER
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.INTEGER,
            false,
            iterationBytes
          )
        ]
      );

      // OID for pbeWithSHAAnd3-KeyTripleDES-CBC
      const oid = node_forge.pki.oids['pbeWithSHAAnd3-KeyTripleDES-CBC'];

      // Get a decryption cipher from the function under test
      const decryptCipher = node_forge.pki.pbe.getCipherForPKCS12PBE(oid, params, password);

      // Derive the same key and IV manually (to encrypt)
      const md = node_forge.md.sha1.create(); // default PRF for this OID
      const key = node_forge.pki.pbe.generatePkcs12Key(password, salt, 1, iterationCount, 24, md);
      md.start(); // reset for IV generation
      const iv = node_forge.pki.pbe.generatePkcs12Key(password, salt, 2, iterationCount, 8, md);

      // Create an encryption cipher (DES-EDE3-CBC)
      const encryptCipher = node_forge.des.startEncrypting(key, iv);

      const plaintext = 'Hello World!';
      encryptCipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
      encryptCipher.finish();
      const ciphertext = encryptCipher.output.getBytes();

      // Decrypt using the cipher returned by getCipherForPKCS12PBE
      decryptCipher.update(node_forge.util.createBuffer(ciphertext, 'raw'));
      decryptCipher.finish();
      const decrypted = decryptCipher.output.getBytes();

      // Verify that decryption matches original plaintext
      assert.strictEqual(decrypted, plaintext);
      done();
    } catch (err) {
      done(err);
    }
  });
});