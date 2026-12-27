const assert = require('assert');
const node_forge = require('node-forge');

describe('ed25519.generateKeyPair', function () {
  // reusable seeds for the suite
  let validSeedString;   // binary string (32‑byte)
  let validSeedUint8;    // Uint8Array view of the same seed
  let validSeedBuffer;   // Buffer view of the same seed

  // helper that validates the shape of a generated key pair
  function assertKeyPairShape(kp) {
    assert.ok(kp, 'key pair object should be returned');
    const pubLen = node_forge.pki.ed25519.constants.PUBLIC_KEY_BYTE_LENGTH;
    const privLen = node_forge.pki.ed25519.constants.PRIVATE_KEY_BYTE_LENGTH;

    // publicKey checks
    assert.ok(
      Buffer.isBuffer(kp.publicKey) || kp.publicKey instanceof Uint8Array,
      'publicKey should be a Buffer or Uint8Array'
    );
    assert.strictEqual(
      kp.publicKey.length,
      pubLen,
      `publicKey length should be ${pubLen}`
    );

    // privateKey checks
    assert.ok(
      Buffer.isBuffer(kp.privateKey) || kp.privateKey instanceof Uint8Array,
      'privateKey should be a Buffer or Uint8Array'
    );
    assert.strictEqual(
      kp.privateKey.length,
      privLen,
      `privateKey length should be ${privLen}`
    );
  }

  before(function () {
    // generate a 32‑byte binary string seed once for the suite
    validSeedString = node_forge.random.getBytesSync(
      node_forge.pki.ed25519.constants.SEED_BYTE_LENGTH
    );
    // Buffer (Node.js Buffer works as Uint8Array)
    validSeedBuffer = Buffer.from(validSeedString, 'binary');
    // Uint8Array view of the same seed
    validSeedUint8 = new Uint8Array(validSeedBuffer);
  });

  after(function () {
    // clean up references
    validSeedString = null;
    validSeedUint8 = null;
    validSeedBuffer = null;
  });

  it('should generate a key pair with correct lengths when no seed is provided', function () {
    const kp = node_forge.ed25519.generateKeyPair();
    assertKeyPairShape(kp);
  });

  it('should embed the supplied binary string seed in the first 32 bytes of the private key', function () {
    const kp = node_forge.ed25519.generateKeyPair({ seed: validSeedString });
    const seedLen = node_forge.pki.ed25519.constants.SEED_BYTE_LENGTH;

    const extractedSeed = kp.privateKey.slice(0, seedLen);
    assert.deepStrictEqual(
      Buffer.from(extractedSeed),
      Buffer.from(validSeedString, 'binary')
    );
  });

  it('should embed the supplied Uint8Array seed in the first 32 bytes of the private key', function () {
    const kp = node_forge.ed25519.generateKeyPair({ seed: validSeedUint8 });
    const seedLen = node_forge.pki.ed25519.constants.SEED_BYTE_LENGTH;

    const extractedSeed = kp.privateKey.slice(0, seedLen);
    assert.deepStrictEqual(
      Buffer.from(extractedSeed),
      Buffer.from(validSeedUint8)
    );
  });

  it('should throw TypeError when seed string length is not 32 bytes', function () {
    const badSeed = 'short'; // length 5
    assert.throws(
      () => node_forge.ed25519.generateKeyPair({ seed: badSeed }),
      TypeError,
      /"seed" must be 32 bytes in length/
    );
  });

  it('should throw TypeError when seed is of an unsupported type', function () {
    const badSeed = 12345; // number, not allowed
    assert.throws(
      () => node_forge.ed25519.generateKeyPair({ seed: badSeed }),
      TypeError,
      /"seed" must be a node\.js Buffer, Uint8Array, or a binary string/
    );
  });

  it('should generate a key pair when called with an empty options object', function () {
    const kp = node_forge.ed25519.generateKeyPair({});
    assertKeyPairShape(kp);
  });

  it('should generate a key pair when options is null (coerced to {})', function () {
    const kp = node_forge.ed25519.generateKeyPair(null);
    assertKeyPairShape(kp);
  });

  it('should embed a binary string seed in the private key and produce reproducible public keys', function () {
    const seed = validSeedString; // 32‑byte binary string
    const kp1 = node_forge.ed25519.generateKeyPair({ seed });
    const kp2 = node_forge.ed25519.generateKeyPair({ seed });

    // Verify key shape
    assertKeyPairShape(kp1);
    assertKeyPairShape(kp2);

    // First 32 bytes of the private key must equal the seed we passed
    const extractedSeed = kp1.privateKey.slice(0, seed.length);
    assert.deepStrictEqual(
      Buffer.from(extractedSeed),
      Buffer.from(seed, 'binary'),
      'privateKey should start with the supplied seed'
    );

    // Re‑using the same seed must yield the same public key
    assert.deepStrictEqual(
      Buffer.from(kp1.publicKey),
      Buffer.from(kp2.publicKey),
      'publicKey should be deterministic for a given seed'
    );
  });

  it('should embed a Buffer seed in the private key and produce reproducible public keys', function () {
    const seed = validSeedBuffer; // 32‑byte Buffer
    const kp1 = node_forge.ed25519.generateKeyPair({ seed });
    const kp2 = node_forge.ed25519.generateKeyPair({ seed });

    assertKeyPairShape(kp1);
    assertKeyPairShape(kp2);

    const extractedSeed = kp1.privateKey.slice(0, seed.length);
    assert.deepStrictEqual(
      Buffer.from(extractedSeed),
      seed,
      'privateKey should start with the supplied Buffer seed'
    );

    assert.deepStrictEqual(
      Buffer.from(kp1.publicKey),
      Buffer.from(kp2.publicKey),
      'publicKey should be deterministic for a given Buffer seed'
    );
  });

  it('should embed a Uint8Array seed in the private key and produce reproducible public keys', function () {
    // Uint8Array view of the same seed
    const seed = new Uint8Array(validSeedBuffer);
    const kp1 = node_forge.ed25519.generateKeyPair({ seed });
    const kp2 = node_forge.ed25519.generateKeyPair({ seed });

    assertKeyPairShape(kp1);
    assertKeyPairShape(kp2);

    const extractedSeed = kp1.privateKey.slice(0, seed.length);
    assert.deepStrictEqual(
      Buffer.from(extractedSeed),
      Buffer.from(seed),
      'privateKey should start with the supplied Uint8Array seed'
    );

    assert.deepStrictEqual(
      Buffer.from(kp1.publicKey),
      Buffer.from(kp2.publicKey),
      'publicKey should be deterministic for a given Uint8Array seed'
    );
  });

  it('should throw TypeError when seed is of an unsupported type (number)', function () {
    const badSeed = 12345;
    assert.throws(
      () => node_forge.ed25519.generateKeyPair({ seed: badSeed }),
      TypeError,
      /"seed" must be a node\.js Buffer, Uint8Array, or a binary string/
    );
  });

  it('should throw TypeError when seed is null', function () {
    assert.throws(
      () => node_forge.ed25519.generateKeyPair({ seed: null }),
      TypeError,
      /"seed" must be a node\.js Buffer, Uint8Array, or a binary string/
    );
  });

  it('should throw TypeError when seed is a plain object', function () {
    assert.throws(
      () => node_forge.ed25519.generateKeyPair({ seed: {} }),
      TypeError,
      /"seed" must be a node\.js Buffer, Uint8Array, or a binary string/
    );
  });
});
