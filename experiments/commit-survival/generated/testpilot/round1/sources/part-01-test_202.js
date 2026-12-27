let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.pbe.getCipher', function(done) {
        // OID for pbeWithSHAAnd3-KeyTripleDES-CBC (PKCS#12)
        const oid = '1.2.840.113549.1.12.1.3';
        // Simple 8‑byte salt (must be a ByteStringBuffer)
        const salt = node_forge.util.createBuffer('12345678', 'raw');
        // PKCS#12 iteration count – using 1 for speed in the test
        const params = { salt: salt, count: 1 };
        const password = 'testPassword';
        const plaintext = 'Hello, world!';

        // Obtain a cipher for encryption
        const encryptCipher = node_forge.pki.pbe.getCipher(oid, params, password);
        encryptCipher.start();
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encryptOk = encryptCipher.finish();
        assert.ok(encryptOk, 'encryption should finish successfully');
        const encrypted = encryptCipher.output.getBytes();

        // Obtain a new cipher for decryption (must be a fresh instance)
        const decryptCipher = node_forge.pki.pbe.getCipher(oid, params, password);
        decryptCipher.start();
        decryptCipher.update(node_forge.util.createBuffer(encrypted));
        const decryptOk = decryptCipher.finish();
        assert.ok(decryptOk, 'decryption should finish successfully');
        const decrypted = decryptCipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'decrypted text should equal original plaintext');

        done();
    });
});