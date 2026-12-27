const assert = require('assert');
const node_forge = require('node-forge');

describe('tls.CipherSuites.TLS_RSA_WITH_AES_256_CBC_SHA.initSecurityParameters', function () {
  let suite; // reference to the cipher suite object
  let sp;    // security parameters object used in each test

  // Runs once before all tests in this block
  before(function () {
    // Grab the specific cipher suite from the exported node-forge TLS namespace
    suite = node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_256_CBC_SHA;
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh, empty security‑parameters object for isolation
    sp = {};
  });

  // Runs after each individual test
  afterEach(function () {
    // Clean up the reference – not strictly required but keeps the
    // environment tidy if more tests are added later
    sp = null;
  });

  // Runs once after all tests have finished
  after(function () {
    suite = null;
  });

  it('should set the correct bulk cipher algorithm', function () {
    suite.initSecurityParameters(sp);
    assert.strictEqual(
      sp.bulk_cipher_algorithm,
      node_forge.tls.BulkCipherAlgorithm.aes,
      'bulk_cipher_algorithm should be aes'
    );
  });

  it('should configure cipher type, key lengths and block size', function () {
    suite.initSecurityParameters(sp);
    assert.strictEqual(sp.cipher_type, node_forge.tls.CipherType.block, 'cipher_type should be block');
    assert.strictEqual(sp.enc_key_length, 32, 'enc_key_length should be 32 bytes for AES‑256');
    assert.strictEqual(sp.block_length, 16, 'block_length should be 16 bytes');
    assert.strictEqual(sp.fixed_iv_length, 16, 'fixed_iv_length should be 16 bytes');
    assert.strictEqual(sp.record_iv_length, 16, 'record_iv_length should be 16 bytes');
  });

  it('should set MAC algorithm and lengths correctly', function () {
    suite.initSecurityParameters(sp);
    assert.strictEqual(sp.mac_algorithm, node_forge.tls.MACAlgorithm.hmac_sha1, 'mac_algorithm should be hmac_sha1');
    assert.strictEqual(sp.mac_length, 20, 'mac_length should be 20 bytes');
    assert.strictEqual(sp.mac_key_length, 20, 'mac_key_length should be 20 bytes');
  });
});
