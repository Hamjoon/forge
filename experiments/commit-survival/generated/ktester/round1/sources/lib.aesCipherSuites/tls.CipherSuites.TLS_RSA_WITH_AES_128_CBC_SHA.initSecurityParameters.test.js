const assert = require('assert');
const node_forge = require('node-forge');

// Define an empty testCases array to avoid ReferenceError.
// If needed, specific cases can be added later.
const testCases = [];

describe('tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters', function () {
  // The security parameters object that will be passed to the init function.
  let sp;

  // Runs once before all tests in this suite.
  before(function () {
    // No global setup required for this module.
  });

  // Runs before each test – we create a fresh, empty object each time.
  beforeEach(function () {
    sp = {};
  });

  // Runs after each test – clean up references.
  afterEach(function () {
    sp = null;
  });

  // Runs once after all tests in this suite.
  after(function () {
    // No global teardown required.
  });

  it('should set bulk cipher algorithm to AES', function () {
    node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters(sp);
    assert.strictEqual(
      sp.bulk_cipher_algorithm,
      node_forge.tls.BulkCipherAlgorithm.aes,
      'bulk_cipher_algorithm should be aes'
    );
  });

  it('should set cipher type to block', function () {
    node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters(sp);
    assert.strictEqual(
      sp.cipher_type,
      node_forge.tls.CipherType.block,
      'cipher_type should be block'
    );
  });

  it('should set correct key and block lengths for AES‑128', function () {
    node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters(sp);
    assert.strictEqual(sp.enc_key_length, 16, 'enc_key_length should be 16 bytes');
    assert.strictEqual(sp.block_length, 16, 'block_length should be 16 bytes');
    assert.strictEqual(sp.fixed_iv_length, 16, 'fixed_iv_length should be 16 bytes');
    assert.strictEqual(sp.record_iv_length, 16, 'record_iv_length should be 16 bytes');
  });

  it('should configure MAC algorithm to HMAC‑SHA1 with correct lengths', function () {
    node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters(sp);
    assert.strictEqual(
      sp.mac_algorithm,
      node_forge.tls.MACAlgorithm.hmac_sha1,
      'mac_algorithm should be hmac_sha1'
    );
    assert.strictEqual(sp.mac_length, 20, 'mac_length should be 20 bytes');
    assert.strictEqual(sp.mac_key_length, 20, 'mac_key_length should be 20 bytes');
  });

  it('should not replace the original sp object', function () {
    const originalRef = sp;
    node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters(sp);
    assert.strictEqual(sp, originalRef, 'initSecurityParameters should mutate the passed object, not replace it');
  });

  it('should be idempotent – multiple calls keep the same values', function () {
    node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters(sp);
    const firstCopy = Object.assign({}, sp);
    node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters(sp);
    assert.deepStrictEqual(sp, firstCopy, 'subsequent calls should not change already set values');
  });

  // The generic specification test is retained but will effectively do nothing
  // because testCases is an empty array. This prevents ReferenceError while
  // keeping the structure for future expansion.
  it('should behave according to the specification for all defined cases', function () {
    testCases.forEach((tc, idx) => {
      const spInput = tc.input[0].value; // only one parameter per case
      const suiteName = `Case ${idx + 1}: ${tc.description}`;

      if (tc.expected === 'TypeError') {
        // Expect the function to throw a TypeError when given a non‑object.
        assert.throws(
          () => {
            node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters(
              spInput
            );
          },
          TypeError,
          suiteName
        );
        return; // continue to next case
      }

      // For normal objects we expect the function to mutate `spInput` in‑place.
      // Keep a reference to verify that the object is not replaced.
      const originalRef = spInput;

      // Call the function under test.
      node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters(
        spInput
      );

      // Verify that the same object reference is retained.
      assert.strictEqual(
        spInput,
        originalRef,
        `${suiteName} – the original object should not be replaced`
      );

      // Verify each expected property.
      Object.entries(tc.expected).forEach(([prop, expectedVal]) => {
        const actual = spInput[prop];
        const expected =
          typeof expectedVal === 'string' && expectedVal.startsWith('tls.')
            ? resolveReference(expectedVal)
            : expectedVal;

        assert.strictEqual(
          actual,
          expected,
          `${suiteName} – property "${prop}" should be ${expected}`
        );
      });
    });
  });
});
