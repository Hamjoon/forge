const assert = require('assert');
const node_forge = require('node-forge');

// List of all required security‑parameter property names that the
// initSecurityParameters function is expected to set.
const requiredProps = [
  'bulk_cipher_algorithm',
  'cipher_type',
  'enc_key_length',
  'block_length',
  'fixed_iv_length',
  'record_iv_length',
  'mac_algorithm',
  'mac_length',
  'mac_key_length'
];

describe('tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA.initSecurityParameters', function () {
  let sp;

  before(function () {
    // No global setup required.
  });

  beforeEach(function () {
    // Create a fresh security‑parameters object for each test.
    sp = {};
  });

  afterEach(function () {
    // Clean up the reference.
    sp = null;
  });

  after(function () {
    // No global teardown required.
  });

  it('should correctly initialize security parameters for AES‑128‑CBC‑SHA', function () {
    const suite = node_forge.tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'];
    assert.ok(suite, 'Cipher suite should be defined');

    // Invoke the function under test.
    suite.initSecurityParameters(sp);

    // Verify that all expected fields were set.
    const tls = node_forge.tls;
    assert.strictEqual(sp.bulk_cipher_algorithm, tls.BulkCipherAlgorithm.aes, 'bulk_cipher_algorithm');
    assert.strictEqual(sp.cipher_type, tls.CipherType.block, 'cipher_type');
    assert.strictEqual(sp.enc_key_length, 16, 'enc_key_length');
    assert.strictEqual(sp.block_length, 16, 'block_length');
    assert.strictEqual(sp.fixed_iv_length, 16, 'fixed_iv_length');
    assert.strictEqual(sp.record_iv_length, 16, 'record_iv_length');
    assert.strictEqual(sp.mac_algorithm, tls.MACAlgorithm.hmac_sha1, 'mac_algorithm');
    assert.strictEqual(sp.mac_length, 20, 'mac_length');
    assert.strictEqual(sp.mac_key_length, 20, 'mac_key_length');
  });

  it('should correctly initialize security parameters for AES‑128‑CBC‑SHA (plain object)', function () {
    const suite = node_forge.tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'];
    assert.ok(suite, 'Cipher suite should be defined');

    sp = {}; // empty object
    suite.initSecurityParameters(sp);

    const tls = node_forge.tls;
    // Verify each required field.
    assert.strictEqual(sp.bulk_cipher_algorithm, tls.BulkCipherAlgorithm.aes);
    assert.strictEqual(sp.cipher_type, tls.CipherType.block);
    assert.strictEqual(sp.enc_key_length, 16);
    assert.strictEqual(sp.block_length, 16);
    assert.strictEqual(sp.fixed_iv_length, 16);
    assert.strictEqual(sp.record_iv_length, 16);
    assert.strictEqual(sp.mac_algorithm, tls.MACAlgorithm.hmac_sha1);
    assert.strictEqual(sp.mac_length, 20);
    assert.strictEqual(sp.mac_key_length, 20);
  });

  it('should preserve unrelated existing properties while overwriting required ones', function () {
    const suite = node_forge.tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'];
    sp = {
      someOtherProp: 'preserveMe',
      enc_key_length: 0,
      mac_length: 0
    };
    suite.initSecurityParameters(sp);
    const tls = node_forge.tls;

    assert.strictEqual(sp.someOtherProp, 'preserveMe');
    assert.strictEqual(sp.bulk_cipher_algorithm, tls.BulkCipherAlgorithm.aes);
    assert.strictEqual(sp.cipher_type, tls.CipherType.block);
    assert.strictEqual(sp.enc_key_length, 16); // overwritten
    assert.strictEqual(sp.block_length, 16);
    assert.strictEqual(sp.fixed_iv_length, 16);
    assert.strictEqual(sp.record_iv_length, 16);
    assert.strictEqual(sp.mac_algorithm, tls.MACAlgorithm.hmac_sha1);
    assert.strictEqual(sp.mac_length, 20); // overwritten
    assert.strictEqual(sp.mac_key_length, 20);
  });

  it('should return undefined (no explicit return value)', function () {
    const suite = node_forge.tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'];
    sp = {};
    const ret = suite.initSecurityParameters(sp);
    assert.strictEqual(ret, undefined);
  });

  it('should populate required fields on an array (arrays are objects)', function () {
    const suite = node_forge.tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'];
    sp = []; // empty array
    suite.initSecurityParameters(sp);
    const tls = node_forge.tls;

    requiredProps.forEach(prop => {
      assert.ok(prop in sp, `${prop} should exist on the array`);
    });
    assert.strictEqual(sp.enc_key_length, 16);
    assert.strictEqual(sp.mac_length, 20);
  });

  it('should silently fail to write a non‑writable required property', function () {
    const suite = node_forge.tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'];
    sp = { someOtherProp: 'preserveMe' };
    Object.defineProperty(sp, 'enc_key_length', {
      value: 0,
      writable: false,
      configurable: true,
      enumerable: true
    });
    suite.initSecurityParameters(sp);
    const tls = node_forge.tls;

    // non‑writable property stays unchanged
    assert.strictEqual(sp.enc_key_length, 0);
    // other required fields are added/overwritten
    assert.strictEqual(sp.bulk_cipher_algorithm, tls.BulkCipherAlgorithm.aes);
    assert.strictEqual(sp.cipher_type, tls.CipherType.block);
    assert.strictEqual(sp.block_length, 16);
    assert.strictEqual(sp.fixed_iv_length, 16);
    assert.strictEqual(sp.record_iv_length, 16);
    assert.strictEqual(sp.mac_algorithm, tls.MACAlgorithm.hmac_sha1);
    assert.strictEqual(sp.mac_length, 20);
    assert.strictEqual(sp.mac_key_length, 20);
    // unrelated property preserved
    assert.strictEqual(sp.someOtherProp, 'preserveMe');
  });

  it('should silently fail to add new properties on a sealed object', function () {
    const suite = node_forge.tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'];
    sp = Object.seal({});
    suite.initSecurityParameters(sp);
    // No new own properties can be added; the object stays empty.
    assert.deepStrictEqual(Object.keys(sp), []);
  });

  it('should ignore assignment to an accessor‑only property (getter only)', function () {
    const suite = node_forge.tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'];
    sp = {};
    Object.defineProperty(sp, 'mac_length', {
      get: () => 5,
      enumerable: true,
      configurable: true
      // No setter defined → assignment is ignored.
    });
    suite.initSecurityParameters(sp);
    const tls = node_forge.tls;

    // getter still returns original value
    assert.strictEqual(sp.mac_length, 5);
    // other required fields are set normally
    requiredProps.filter(p => p !== 'mac_length').forEach(prop => {
      assert.ok(prop in sp, `${prop} should be present`);
    });
    assert.strictEqual(sp.bulk_cipher_algorithm, tls.BulkCipherAlgorithm.aes);
    assert.strictEqual(sp.cipher_type, tls.CipherType.block);
    assert.strictEqual(sp.enc_key_length, 16);
    assert.strictEqual(sp.block_length, 16);
    assert.strictEqual(sp.fixed_iv_length, 16);
    assert.strictEqual(sp.record_iv_length, 16);
    assert.strictEqual(sp.mac_algorithm, tls.MACAlgorithm.hmac_sha1);
    assert.strictEqual(sp.mac_key_length, 20);
  });

  it('should invoke the Proxy set trap for each required property', function () {
    const suite = node_forge.tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'];
    const setLog = [];
    const handler = {
      set(target, prop, value) {
        setLog.push(prop);
        // allow the set to succeed
        target[prop] = value;
        return true;
      }
    };
    sp = new Proxy({}, handler);
    suite.initSecurityParameters(sp);
    // The set trap should have been called exactly once for each required name.
    assert.deepStrictEqual(setLog.sort(), requiredProps.sort());
  });

  it('should propagate an error thrown from a Proxy set trap', function () {
    const suite = node_forge.tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'];
    const handler = {
      set() {
        throw new Error('set error');
      }
    };
    sp = new Proxy({}, handler);
    assert.throws(() => suite.initSecurityParameters(sp), err => {
      return err instanceof Error && err.message === 'set error';
    });
  });

  it('should throw TypeError when using a revoked Proxy', function () {
    const suite = node_forge.tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'];
    const { proxy, revoke } = Proxy.revocable({}, {});
    revoke(); // now the proxy is revoked
    assert.throws(() => suite.initSecurityParameters(proxy), TypeError);
  });

  it('should throw TypeError when the target object is frozen (cannot assign)', function () {
    const suite = node_forge.tls.CipherSuites['TLS_RSA_WITH_AES_128_CBC_SHA'];
    sp = Object.freeze({});
    // In strict mode assigning to a frozen object throws a TypeError.
    assert.throws(() => suite.initSecurityParameters(sp), TypeError);
  });
});
