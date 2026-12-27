let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.ssh.getPublicKeyFingerprint', function(done) {
        // generate a small RSA key pair (synchronous style using a callback)
        node_forge.pki.rsa.generateKeyPair({bits: 512, workers: 2}, function(err, keypair) {
            if (err) {
                return done(err);
            }
            const publicKey = keypair.publicKey;

            // Default fingerprint (sha1, colon‑separated hex)
            const fpDefault = node_forge.ssh.getPublicKeyFingerprint(publicKey);
            // Same fingerprint but without colons (hex encoding)
            const fpHex = node_forge.ssh.getPublicKeyFingerprint(publicKey, {encoding: 'hex'});
            // Fingerprint using MD5 (hex encoding) – length should be 32 hex chars (16 bytes)
            const fpMD5 = node_forge.ssh.getPublicKeyFingerprint(publicKey, {md: 'md5', encoding: 'hex'});

            // Verify that the colon‑separated version matches the hex version when colons are removed
            const fpDefaultNoColons = fpDefault.spl})    })
})