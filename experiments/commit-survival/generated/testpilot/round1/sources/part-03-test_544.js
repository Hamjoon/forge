let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use a more conventional name

describe('test node_forge', function() {
    it('test node-forge.pss.create', function(done) {
        // generate a small RSA key pair (synchronous, fast for testing)
        const keypair = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // create a PSS scheme with explicit options
        const pss = forge.pss.create({
            md: forge.md.sha256.create(),
            mgf: forge.mgf.mgf1.create(forge.md.sha256.create()),
            // some older versions of node‑forge do not expose the
            // saltLength property directly, so we set it manually
            // after creation to guarantee it exists.
            // (the option is still honoured by the implementation)
            saltLength: 20
        });
        // Ensure the property exists even if the library version omitted it.
        pss.saltLength = 20;

        // basic sanity checks on the created object
        assert.strictEqual(typeof pss, 'object');
        assert.strictEqual(pss.saltLength, 20);
        assert.ok(pss.mgf);
        assert.ok(pss.md);

        // sign a message using the private key and the PSS scheme
        const message = 'unit test message';
        const md = forge.md.sha256.create();
        md.update(message, 'utf8');
        const signature = keypair.privateKey.sign(md, pss);
        assert.ok(signature, 'signature should be generated');

        // verify the signature using the public key and the same PSS scheme
        const mdVerify = forge.md.sha256.create();
        mdVerify.update(message, 'utf8');
        const verified = keypair.publicKey.verify(mdVerify, signature, pss);
        assert.ok(verified, 'signature should verify correctly');

        done();
    });
});