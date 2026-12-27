let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.pbe.getCipherForPKCS12PBE', function(done) {
    // OID for pbeWithSHAAnd3-KeyTripleDES-CBC (PKCS#12)
    const oid = '1.2.840.113549.1.12.1.3';
    // Simple deterministic parameters
    const params = {
      // a short, deterministic salt (binary string)
      salt: '12345678',
      // iteration count (must be >=1)
      count: 1
    };
    const password = 'testPassword';

    // Obtain the cipher for the given OID/params/password
    const cipher = node_forge.pki.pbe.getCipherForPKCS12PBE(oid, params, password);

    // The returned object should be a Forge cipher with the expected algorithm
    // For this OID the algorithm is 3DES-CBC.
    assert.strictEqual(cipher.algorithm, '3DES-CBC');

    // Verify that the cipher can encrypt and decrypt a short message.
    const plaintext = 'Hello, Forge!';
    const buffer = node_forge.util.createBuffer(plaintext, 'utf8');

    // Encrypt
    cipher.start({iv: cipher.iv});
    cipher.update(buffer);
    const encryptSuccess = cipher.finish();
    assert.ok(encryptSuccess, 'Encryption should succeed');
    const encrypted = cipher.output.getBytes();

    // Decrypt – create a new cipher instance with the same parameters
    const decipher = node_forge.pki.pbe.getCipherForPKCS12PBE(oid, params, password);
    decipher.start({iv: decipher.iv});
    decipher.update(node_forge.util.createBuffer(encrypted, 'raw'));
    const decryptSuccess = decipher.finish();
    assert.ok(decryptSuccess, 'Decryption should succeed');
    const decrypted = decipher.output.getBytes();

    // The decrypted text should match the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

    done();
  });
});