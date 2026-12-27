let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters', function(done) {
    // Prepare a fresh security parameters object
    const sp = {};

    // Invoke the function under test
    node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters(sp);

    // Verify that all expected fields are set correctly
    assert.strictEqual(sp.bulk_cipher_algorithm, node_forge.tls.BulkCipherAlgorithm.aes, 'bulk_cipher_algorithm should be aes');
    assert.strictEqual(sp.cipher_type, node_forge.tls.CipherType.block, 'cipher_type should be block');
    assert.strictEqual(sp.enc_key_length, 16, 'enc_key_length should be 16');
    assert.strictEqual(sp.block_length, 16, 'block_length should be 16');
    assert.strictEqual(sp.fixed_iv_length, 16, 'fixed_iv_length should be 16');
    assert.strictEqual(sp.record_iv_length, 16, 'record_iv_length should be 16');
    assert.strictEqual(sp.mac_algorithm, node_forge.tls.MACAlgorithm.hmac_sha1, 'mac_algorithm should be hmac_sha1');
    assert.strictEqual(sp.mac_length, 20, 'mac_length should be 20');
    assert.strictEqual(sp.mac_key_length, 20, 'mac_key_length should be 20');

    done();
  });
});