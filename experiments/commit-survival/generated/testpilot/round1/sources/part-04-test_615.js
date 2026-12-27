let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_256_CBC_SHA.initSecurityParameters', function(done) {
    // Create a minimal security parameters object that the init function expects.
    const sp = {};

    // Call the initSecurityParameters method for the specific cipher suite.
    const suite = node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_256_CBC_SHA;
    suite.initSecurityParameters(sp);

    // The suite should have populated the security parameters with the expected values.
    // According to the TLS spec, TLS_RSA_WITH_AES_256_CBC_SHA uses:
    //   - MAC algorithm: SHA-1 (20‑byte MAC)
    //   - Cipher algorithm: AES‑256‑CBC
    //   - Key length: 32 bytes (256 bits)
    //   - IV length: 16 bytes (AES block size)
    //   - MAC length: 20 bytes
    //   - Is a block cipher (not a stream cipher)
    const expected = {
      macAlgorithm: 'sha1',
      macLength: 20,
      cipherAlgorithm: 'AES-CBC',
      keyLength: 32,
      ivLength: 16,
      isBlockCipher: true,
      isStreamCipher: false
    };

    // Verify that the security parameters contain at least the expected fields.
    // The actual object may contain additional fields; we only check the ones we care about.
    assert.strictEqual(sp.macAlgorithm, expected.macAlgorithm, 'MAC algorithm should be SHA-1');
    assert.strictEqual(sp.macLength, expected.macLength, 'MAC length should be 20 bytes');
    assert.strictEqual(sp.cipherAlgorithm, expected.cipherAlgorithm, 'Cipher algorithm should be AES-CBC');
    assert.strictEqual(sp.keyLength, expected.keyLength, 'Key length should be 32 bytes');
    assert.strictEqual(sp.ivLength, expected.ivLength, 'IV length should be 16 bytes');
    assert.strictEqual(sp.isBlockCipher, expected.isBlockCipher, 'Should be a block cipher');
    assert.strictEqual(sp.isStreamCipher, expected.isStreamCipher, 'Should not be a stream cipher');

    done();
  });
});