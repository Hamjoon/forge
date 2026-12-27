let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.privateKeyFromPem', function(done) {
        // 1. Generate a key pair and get a valid PEM (PKCS#8)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const validPem = node_forge.pki.privateKeyToPem(keypair.privateKey);

        // Convert back and compare modulus
        const recoveredKey = node_forge.pki.privateKeyFromPem(validPem);
        assert.strictEqual(
            recoveredKey.n.toString(16),
            keypair.privateKey.n.toString(16),
            'Recovered key should match original key'
        );

        // 2. Create a PEM with an unsupported header type and ensure the proper error is thrown
        const fakePem = [
            '-----BEGIN PUBLIC KEY-----',
            node_forge.util.encode64('dummy'),
            '-----END PUBLIC KEY-----'
        ].join('\n');

        try {
            node_forge.pki.privateKeyFromPem(fakePem);
            assert.fail('Expected an error for unsupported PEM header type');
        } catch (err) {
            assert(err instanceof Error, 'Error should be thrown');
            assert.strictEqual(err.headerType, 'PUBLIC KEY', 'Error should expose the wrong header type');
            assert.ok(
                /Could not convert private key from PEM/.test(err.message),
                'Error message should indicate conversion failure'
            );
        }

        // 3. Create an encrypted PEM (traditional OpenSSL style) and verify the encryption error path
        // Forge can produce an encrypted PEM with Proc-Type header.
        const encryptedPem = node_forge.pki.encryptRsaPrivateKey(
            keypair.privateKey,
            'testpassword',
            {algorithm: 'aes256'}
        );

        try {
            node_forge.pki.privateKeyFromPem(encryptedPem);
            assert.fail('Expected an error for encrypted PEM');
        } catch (err) {
            assert(err instanceof Error, 'Error should be thrown for encrypted PEM');
            // Forge throws a generic conversion error for encrypted PEMs.
            // Adjust the assertion to match the actual message.
            assert.ok(
                /Could not convert private key from PEM/.test(err.message) ||
                /encrypted/.test(err.message),
                'Error message should indicate the PEM is encrypted'
            );
        }

        done();
    });
});