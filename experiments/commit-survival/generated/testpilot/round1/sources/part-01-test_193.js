let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.rsa.setPrivateKey', function(done) {
        // Generate a small RSA key pair (synchronous callback style)
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) return done(err);

            // Extract the private key components
            const priv = keypair.privateKey;
            const n   = priv.n;
            const e   = priv.e;
            const d   = priv.d;
            const p   = priv.p;
            const q   = priv.q;
            const dP  = priv.dP;
            const dQ  = priv.dQ;
            const qInv= priv.qInv;

            // Re‑create a private key using setPrivateKey
            const recreated = node_forge.pki.rsa.setPrivateKey(n, e, d, p, q, dP, dQ, qInv);

            // Verify that the components match the original
            assert(recreated.n.equals(n), 'Modulus n does not match');
            assert(recreated.e.equals(e), 'Public exponent e does not match');
            assert(recreated.d.equals(d), 'Private exponent d does not match');
            assert(recreated.p.equals(p), 'Prime p does not match');
            assert(recreated.q.equals(q), 'Prime q does not match');
            assert(recreated.dP.equals(dP), 'dP does not match');
            assert(recreated.dQ.equals(dQ), 'dQ does not match');
            assert(recreated.qInv.equals(qInv), 'qInv does not match');

            // Test that the recreated key can decrypt data encrypted with the original public key
            const plaintext = 'Hello, node-forge!';
            const encrypted = keypair.publicKey.encrypt(plaintext);
            const decrypted = recreated.decrypt(encrypted);
            assert.strictEqual(decrypted, plaintext, 'Decrypted text does not match original');

            done();
        });
    });
});