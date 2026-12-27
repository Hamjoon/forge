let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.getPublicKeyFingerprint', function(done) {
        // Generate a deterministic RSA key pair (small key for speed)
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) return done(err);
            // Compute fingerprint using the public API
            const fp = node_forge.pki.getPublicKeyFingerprint(keypair.publicKey, {md: node_forge.md.sha1.create(), encoding: 'hex'});
            // Manually compute the expected fingerprint:
            // 1. Convert the public key to ASN.1 SubjectPublicKeyInfo
            const spkiAsn1 = node_forge.pki.publicKeyToAsn1(keypair.publicKey);
            // 2. DER‑encode the ASN.1 structure
            const derBytes = node_forge.asn1.toDer(spkiAsn1).getBytes();
            // 3. Hash the DER bytes with SHA‑1
            const md = node_forge.md.sha1.create();
            md.update(derBytes);
            const expected = md.digest().toHex();
            // Verify that the two fingerprints match
            assert.strictEqual(fp, expected, 'Fingerprint should match manual SHA‑1 hash');
            // Also verify the length (SHA‑1 hex string = 40 characters)
            assert.strictEqual(fp.length, 40, 'Fingerprint length should be 40 hex characters');
            done();
        });
    });
});