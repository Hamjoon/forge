let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pss.create', function(done) {
        // Create a PSS scheme object with default options
        let pss = node_forge.pss.create();

        // Verify that the returned object has the expected methods
        assert.strictEqual(typeof pss.create, 'function');
        assert.strictEqual(typeof pss.verify, 'function');

        // Generate a small RSA key pair synchronously (sufficient for a unit test)
        let keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

        // Message to be signed
        let message = 'Hello, world!';

        // Create a SHA‑1 message digest
        let md = node_forge.md.sha1.create();
        md.update(message, 'utf8');

        // Sign the digest with the private key using the PSS scheme
        let signature = keypair.privateKey.sign(md, pss);

        // Verify the signature with the public key
        let md2 = node_forge.md.sha1.create();
        md2.update(message, 'utf8');
        let verified = keypair.publicKey.verify(md2.digest().bytes(), signature, pss);

        // The verification should succeed
        assert.strictEqual(verified, true);
        done();
    });
});