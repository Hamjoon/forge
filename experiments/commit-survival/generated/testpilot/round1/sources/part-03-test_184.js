let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.pki.privateKeyFromAsn1', function(done) {
        // generate a small RSA key pair (fast for tests)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const original = keypair.privateKey;

        // 1️⃣ Direct RSAPrivateKey ASN.1 round‑trip
        const rsaPrivAsn1 = node_forge.pki.privateKeyToAsn1(original);
        const parsed1 = node_forge.pki.privateKeyFromAsn1(rsaPrivAsn1);

        // verify all components are identical
        assert.ok(original.n.equals(parsed1.n), 'modulus (n) matches');
        assert.ok(original.e.equals(parsed1.e), 'public exponent (e) matches');
        assert.ok(original.d.equals(parsed1.d), 'private exponent (d) matches');
        assert.ok(original.p.equals(parsed1.p), 'prime1 (p) matches');
        assert.ok(original.q.equals(parsed1.q), 'prime2 (q) matches');
        assert.ok(original.dP.equals(parsed1.dP), 'exponent1 (dP) matches');
        assert.ok(original.dQ.equals(parsed1.dQ), 'exponent2 (dQ) matches');
        assert.ok(original.qInv.equals(parsed1.qInv), 'coefficient (qInv) matches');

        // 2️⃣ PKCS#8 PrivateKeyInfo wrapper round‑trip
        const pkcs8Asn1 = node_forge.pki.wrapRsaPrivateKey(rsaPrivAsn1);
        const parsed2 = node_forge.pki.privateKeyFromAsn1(pkcs8Asn1);

        // verify again after the PKCS#8 wrapper
        assert.ok(original.n.equals(parsed2.n), 'modulus (n) matches PKCS#8');
        assert.ok(original.e.equals(parsed2.e), 'public exponent (e) matches PKCS#8');
        assert.ok(original.d.equals(parsed2.d), 'private exponent (d) matches PKCS#8');
        assert.ok(original.p.equals(parsed2.p), 'prime1 (p) matches PKCS#8');
        assert.ok(original.q.equals(parsed2.q), 'prime2 (q) matches PKCS#8');
        assert.ok(original.dP.equals(parsed2.dP), 'exponent1 (dP) matches PKCS#8');
        assert.ok(original.dQ.equals(parsed2.dQ), 'exponent2 (dQ) matches PKCS#8');
        assert.ok(original.qInv.equals(parsed2.qInv), 'coefficient (qInv) matches PKCS#8');

        done();
    });
});