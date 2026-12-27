let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.pki.getPublicKeyFingerprint', function(done) {
        // generate a small RSA key pair (synchronous generation is not provided,
        // so we use the async API and call `done` when finished)
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) return done(err);
            const publicKey = keypair.publicKey;

            // default call – returns a MessageDigest object
            const defaultDigest = node_forge.pki.getPublicKeyFingerprint(publicKey);
            assert(defaultDigest && typeof defaultDigest.toHex === 'function');
            const defaultHex = defaultDigest.toHex();

            // explicit hex encoding – should match the default hex representation
            const hexFingerprint = node_forge.pki.getPublicKeyFingerprint(publicKey, {encoding: 'hex'});
            assert.strictEqual(hexFingerprint, defaultHex);

            // hex with delimiter – verify delimiter insertion
            const delimited = node_forge.pki.getPublicKeyFingerprint(publicKey, {
                encoding: 'hex',
                delimiter: ':'
            });
            const expectedDelimited = defaultHex.match(/.{2}/g).join(':');
            assert.strictEqual(delimited, expectedDelimited);

            // binary encoding – should be a raw string of 20 bytes (SHA‑1 length)
            const binaryFingerprint = node_forge.pki.getPublicKeyFingerprint(publicKey, {encoding: 'binary'});
            assert.strictEqual(typeof binaryFingerprint, 'string');
            assert.strictEqual(binaryFingerprint.length, 20); // SHA‑1 produces 20 bytes

            // SubjectPublicKeyInfo type – also returns a hex string of the same length
            const spkiHex = node_forge.pki.getPublicKeyFingerprint(publicKey, {
                type: 'SubjectPublicKeyInfo',
                encoding: 'hex'
            });
            assert.strictEqual(typeof spkiHex, 'string');
            assert.strictEqual(spkiHex.length, 40); // 20 bytes * 2 hex chars

            // unknown fingerprint type – should throw
            assert.throws(() => {
                node_forge.pki.getPublicKeyFingerprint(publicKey, {type: 'Unknown'});
            }, /Unknown fingerprint type/);

            // unknown encoding – should throw
            assert.throws(() => {
                node_forge.pki.getPublicKeyFingerprint(publicKey, {encoding: 'base64'});
            }, /Unknown encoding/);

            done();
        });
    });
});