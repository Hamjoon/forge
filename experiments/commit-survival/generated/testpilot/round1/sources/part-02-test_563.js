let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters', function(done) {
        // Create a fresh security parameters object
        let sp = {};

        // Call the initSecurityParameters method for the specific cipher suite
        node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters(sp);

        // Verify that the expected properties have been set
        // Cipher suite specifics for TLS_RSA_WITH_AES_128_CBC_SHA
        assert.strictEqual(sp.cipherAlgorithm, 'AES-CBC', 'cipherAlgorithm should be AES-CBC');
        assert.strictEqual(sp.macAlgorithm, 'sha1', 'macAlgorithm should be sha1');
        assert.strictEqual(sp.keyLength, 16, 'keyLength should be 16 bytes (128 bits)');
        assert.strictEqual(sp.ivLength, 16, 'ivLength should be 16 bytes for AES-CBC');
        assert.strictEqual(sp.isExport, false, 'isExport should be false');
        assert.strictEqual(sp.isBlockCipher, true, 'isBlockCipher should be true');
        assert.strictEqual(sp.isStreamCipher, false, 'isStreamCipher should be false');
        assert.strictEqual(sp.isAEAD, false, 'isAEAD should be false');

        // Additional sanity checks – ensure no unexpected properties are undefined
        assert.ok(sp.cipher, 'cipher property should be defined (even if null/placeholder)');
        assert.ok(sp.mac, 'mac property should be defined (even if null/placeholder)');

        done();
    });
});