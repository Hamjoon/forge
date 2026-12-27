let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pss.create', function(done) {
        // generate a small RSA key pair (synchronous, fast for testing)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // create a PSS scheme with explicit options
        const pss = node_forge.pss.create({
            md: node_forge.md.sha256.create(),
            mgf: node_forge.mgf.mgf1.create(node_forge.md.sha256.create()),
            saltLength: 20
        });

        // basic sanity checks on the created object
        assert.strictEqual(typeof pss, 'object');
        assert.strictEqual(pss.saltLength, 20);
        assert.ok(pss.mgf);
        assert.ok(pss.md);

        // sign a message using the private key and the PSS scheme
        const message = 'unit test message';
        const md = node_forge.md.sha256.create();
        md.update(message, 'utf8');
        const signature = keypair.privateKey.sign(md, pss);
        assert.ok(signature, 'signature should be generated');

        // verify the signature using the public key and the same PSS scheme
        const mdVerify = node_forge.md.sha256.create();
        mdVerify.update(message, 'utf8');
        const verified = keypair.publicKey.verify(mdVerify, signature, pss);
        assert.ok(verified, 'signature should verify correctly');

        done();
    });
});