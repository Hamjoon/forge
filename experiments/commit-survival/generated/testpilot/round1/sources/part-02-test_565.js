let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters', function (done) {
    // Create a fresh security parameters object
    let sp = {};

    // Call the initSecurityParameters method for the specific cipher suite
    node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters(sp);

    // Verify that the expected properties have been set.
    // In node‑forge the algorithm, key length and IV length are stored on the
    // `cipher` and `mac` objects rather than directly on the security‑parameters
    // object.
    assert.ok(sp.cipher, 'cipher property should be defined');
    assert.ok(sp.mac, 'mac property should be defined');

    // Cipher suite specifics for TLS_RSA_WITH_AES_128_CBC_SHA
    assert.strictEqual(sp.cipher.algorithm, 'AES-CBC', 'cipher.algorithm should be AES-CBC');
    assert.strictEqual(sp.mac.algorithm, 'sha1', 'mac.algorithm should be sha1');
    assert.strictEqual(sp.cipher.keyLength, 16, 'cipher.keyLength should be 16 bytes (128 bits)');
    assert.strictEqual(sp.cipher.ivLength, 16, 'cipher.ivLength should be 16 bytes for AES-CBC');

    // Boolean flags are set directly on the security‑parameters object
    assert.strictEqual(sp.isExport, false, 'isExport should be false');
    assert.strictEqual(sp.isBlockCipher, true, 'isBlockCipher should be true');
    assert.strictEqual(sp.isStreamCipher, false, 'isStreamCipher should be false');
    assert.strictEqual(sp.isAEAD, false, 'isAEAD should be false');

    done();
  });
});