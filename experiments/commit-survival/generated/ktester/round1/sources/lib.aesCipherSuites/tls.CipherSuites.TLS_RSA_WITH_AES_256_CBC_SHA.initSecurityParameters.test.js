const assert = require('assert');
const node_forge = require('node-forge');

describe('tls.CipherSuites.TLS_RSA_WITH_AES_256_CBC_SHA.initSecurityParameters', function () {
  let sp;    // SecurityParameters placeholder
  let suite; // Reference to the cipher‑suite object

  // Runs once before all tests
  before(function () {
    // Grab the specific cipher suite from the exported TLS namespace
    suite = node_forge.tls.CipherSuites['TLS_RSA_WITH_AES_256_CBC_SHA'];
    assert(suite, 'TLS_RSA_WITH_AES_256_CBC_SHA suite must exist');
  });

  // Runs before each test – give us a fresh, empty object each time
  beforeEach(function () {
    sp = {};
  });

  // No per‑test cleanup required for this simple object mutation
  afterEach(function () {});

  // No global teardown required
  after(function () {});

  it('should correctly populate the SecurityParameters object', function () {
    // Invoke the function under test
    suite.initSecurityParameters(sp);

    // Grab the TLS namespace for convenient access to enum values
    const tls = node_forge.tls;

    // Verify every property that initSecurityParameters is expected to set
    assert.strictEqual(
      sp.bulk_cipher_algorithm,
      tls.BulkCipherAlgorithm.aes,
      'bulk_cipher_algorithm should be aes'
    );
    assert.strictEqual(
      sp.cipher_type,
      tls.CipherType.block,
      'cipher_type should be block'
    );
    assert.strictEqual(sp.enc_key_length, 32, 'enc_key_length should be 32 bytes for AES‑256');
    assert.strictEqual(sp.block_length, 16, 'block_length should be 16 bytes');
    assert.strictEqual(sp.fixed_iv_length, 16, 'fixed_iv_length should be 16 bytes');
    assert.strictEqual(sp.record_iv_length, 16, 'record_iv_length should be 16 bytes');
    assert.strictEqual(
      sp.mac_algorithm,
      tls.MACAlgorithm.hmac_sha1,
      'mac_algorithm should be hmac_sha1'
    );
    assert.strictEqual(sp.mac_length, 20, 'mac_length should be 20 bytes (SHA‑1)');
    assert.strictEqual(sp.mac_key_length, 20, 'mac_key_length should be 20 bytes (SHA‑1)');
  });
});
