let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node_forge.pki.pbe.getCipherForPBES2', function(done) {
    // PBES2 OID
    const pbes2Oid = '1.2.840.113549.1.5.13';
    // PBKDF2 OID
    const pbkdf2Oid = '1.2.840.113549.1.5.12';
    // AES-128-CBC OID
    const aes128CbcOid = '2.16.840.1.101.3.4.1.2';

    // Fixed salt and IV for deterministic test
    const salt = node_forge.util.createBuffer('0102030405060708', 'raw');
    const iv = node_forge.util.createBuffer('0102030405060708090a0b0c0d0e0f10', 'raw');

    // Build PBES2 parameters object as expected by getCipherForPBES2
    const params = {
      keyDerivationFunc: {
        algorithm: { oid: pbkdf2Oid },
        parameters: {
          salt: salt,
          iterationCount: 1
        }
      },
      encryptionScheme: {
        algorithm: { oid: aes128CbcOid },
        parameters: iv
      }
    };

    const password = 'testpassword';
    const plaintext = 'Hello, Forge!';

    // Obtain a cipher for encryption
    const encryptCipher = node_forge.pki.pbe.getCipherForPBES2(pbes2Oid, params, password);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
    encryptCipher.finish();
    const encrypted = encryptCipher.output.getBytes();

    // Obtain a new cipher for decryption (same parameters/password)
    const decryptCipher = node_forge.pki.pbe.getCipherForPBES2(pbes2Oid, params, password);
    decryptCipher.start({ iv: iv });
    decryptCipher.update(node_forge.util.createBuffer(encrypted, 'raw'));
    decryptCipher.finish();
    const decrypted = decryptCipher.output.getBytes();

    // Verify that decryption yields the original plaintext
    assert.strictEqual(decrypted, plaintext);
    done();
  });
});