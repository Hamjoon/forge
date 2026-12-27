let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.pki.privateKeyToRSAPrivateKey', function(done) {
        // Generate a small RSA key pair (synchronous for test speed)
        const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

        // Convert the generic private key to an RSA private key
        const rsaKey = node_forge.pki.privateKeyToRSAPrivateKey(keypair.privateKey);

        // Verify that all RSA parameters are preserved
        assert.strictEqual(rsaKey.n.compareTo(keypair.privateKey.n), 0, 'modulus (n) differs');
        assert.strictEqual(rsaKey.e.compareTo(keypair.privateKey.e), 0, 'public exponent (e) differs');
        assert.strictEqual(rsaKey.d.compareTo(keypair.privateKey.d), 0, 'private exponent (d) differs');
        assert.strictEqual(rsaKey.p.compareTo(keypair.privateKey.p), 0, 'prime p differs');
        assert.strictEqual(rsaKey.q.compareTo(keypair.privateKey.q), 0, 'prime q differs');
        assert.strictEqual(rsaKey.dP.compareTo(keypair.privateKey.dP), 0, 'exponent dP differs');
        assert.strictEqual(rsaKey.dQ.compareTo(keypair.privateKey.dQ), 0, 'exponent dQ differs');
        assert.strictEqual(rsaKey.qInv.compareTo(keypair.privateKey.qInv), 0, 'coefficient qInv differs');

        done();
    });
});