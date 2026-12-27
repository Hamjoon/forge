let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.pkcs5.pbkdf2', function(done) {
        // Test vector from RFC 6070:
        // Password: "password"
        // Salt: "salt"
        // Iterations: 1
        // dkLen: 20
        // Hash: SHA-1
        // Expected derived key (hex):
        // 0c60c80f961f0e71f3a9b524af6012062fe037a6
        const password = 'password';
        const salt = 'salt';
        const iterations = 1;
        const dkLen = 20;
        const md = node_forge.md.sha1.create();

        node_forge.pkcs5.pbkdf2(password, salt, iterations, dkLen, md, function(err, derivedKey) {
            assert.ifError(err);
            const derivedHex = node_forge.util.bytesToHex(derivedKey);
            assert.strictEqual(derivedHex, '0c60c80f961f0e71f3a9b524af6012062fe037a6');
            done();
        });
    });
});