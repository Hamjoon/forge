const assert = require('assert');
const node_forge = require('node-forge');

describe('kem.rsa.create', function () {
  // shared fixtures
  let publicKey;
  let privateKey;
  let kdf;
  let kem;

  // -------------------------------------------------------------------------
  // Global setup – generate RSA keys and a deterministic KDF instance
  // -------------------------------------------------------------------------
  before(function () {
    // Generate a small RSA key pair (512‑bit) – sufficient for unit tests
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    publicKey = keypair.publicKey;
    privateKey = keypair.privateKey;

    // Create a KDF1 instance that uses SHA‑256 as the underlying hash
    const md = node_forge.md.sha256.create();
    kdf = new node_forge.kem.kdf1(md);
  });

  // -------------------------------------------------------------------------
  // Per‑test setup – create a fresh KEM object for each test case
  // -------------------------------------------------------------------------
  beforeEach(function () {
    kem = node_forge.kem.rsa.create(kdf);
  });

  // -------------------------------------------------------------------------
  // No per‑test teardown required for this module
  // -------------------------------------------------------------------------
  afterEach(function () {
    // placeholder for potential future cleanup
  });

  // -------------------------------------------------------------------------
  // Global teardown – nothing special to release
  // -------------------------------------------------------------------------
  after(function () {
    // placeholder for potential future cleanup
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------
  it('encrypt should return an encapsulation and a key of the requested length', function () {
    const keyLength = 32; // bytes
    const result = kem.encrypt(publicKey, keyLength);

    // basic shape checks
    assert.ok(result);
    assert.strictEqual(typeof result.encapsulation, 'string');
    assert.strictEqual(typeof result.key, 'string');

    // encapsulation length must equal the RSA modulus size in bytes
    const expectedEncapLen = Math.ceil(publicKey.n.bitLength() / 8);
    assert.strictEqual(result.encapsulation.length, expectedEncapLen);

    // generated key length must match the caller's request
    assert.strictEqual(result.key.length, keyLength);
  });

  it('decrypt should recover the same secret key produced by encrypt', function () {
    const keyLength = 24; // bytes
    const { encapsulation, key } = kem.encrypt(publicKey, keyLength);
    const recovered = kem.decrypt(privateKey, encapsulation, keyLength);

    // The recovered key must be identical to the one generated during encrypt
    assert.strictEqual(recovered, key);
  });

  // -------------------------------------------------------------------------
  // encrypt uses forge.random when no custom PRNG is supplied
  // -------------------------------------------------------------------------
  it('encrypt uses forge.random when no custom PRNG is supplied', function () {
    // Stub forge.random.getBytesSync to return 0xDD repeatedly
    const originalGetBytesSync = node_forge.random.getBytesSync;
    try {
      node_forge.random.getBytesSync = function (byteLength) {
        return '\u00dd'.repeat(byteLength);
      };

      const customKdf = {
        generate: function (x, length) {
          return 'DEF_KDF_' + x + '_' + length;
        }
      };
      const kemLocal = node_forge.kem.rsa.create(customKdf, {}); // no prng in options

      // Construct a minimal public key compatible with the KEM implementation
      const BigInteger = require('node-forge').jsbn.BigInteger;
      const pubKey = {
        n: new BigInteger('FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF', 16), // 128‑bit modulus
        encrypt: function (r, scheme) { return 'ENC_' + r; },
        // Provide a bitLength method that mirrors the modulus size
        bitLength: function () { return 128; }
      };

      // Determine the expected random byte length based on the modulus size
      const randByteLen = Math.ceil(pubKey.n.bitLength() / 8);

      const result = kemLocal.encrypt(pubKey, 6);
      assert.strictEqual(
        result.encapsulation,
        'ENC_' + '\u00dd'.repeat(randByteLen),
        'Encapsulation should be built from the stubbed PRNG bytes'
      );
      assert.strictEqual(
        result.key,
        'DEF_KDF_' + '\u00dd'.repeat(randByteLen) + '_6',
        'Key derivation should use the same random bytes'
      );
    } finally {
      // Restore original function to avoid side‑effects on other tests
      node_forge.random.getBytesSync = originalGetBytesSync;
    }
  });
});
