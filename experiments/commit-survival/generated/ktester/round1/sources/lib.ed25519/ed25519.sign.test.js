const assert = require('assert');
const node_forge = require('node-forge');

describe('ed25519.sign', function () {
  // Shared fixtures
  let keyPair;
  const message = 'The quick brown fox jumps over the lazy dog';

  before(function () {
    // generate a deterministic key pair once for the suite
    keyPair = node_forge.ed25519.generateKeyPair();
    // keyPair.privateKey is 64‑byte, keyPair.publicKey is 32‑byte
    assert.ok(Buffer.isBuffer(keyPair.privateKey) || keyPair.privateKey instanceof Uint8Array);
    assert.ok(Buffer.isBuffer(keyPair.publicKey) || keyPair.publicKey instanceof Uint8Array);
  });

  beforeEach(function () {
    // nothing required per‑test at the moment
  });

  afterEach(function () {
    // nothing to clean up per‑test
  });

  after(function () {
    // suite‑wide cleanup (none needed)
  });

  it('should produce a valid signature using a full private key', function () {
    const sig = node_forge.ed25519.sign({
      message,
      encoding: 'utf8',
      privateKey: keyPair.privateKey
    });

    // signature must be 64 bytes
    assert.strictEqual(sig.length, node_forge.ed25519.constants.SIGN_BYTE_LENGTH);

    // verification should succeed
    const verified = node_forge.ed25519.verify({
      message,
      encoding: 'utf8',
      signature: sig,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(verified, true);
  });

  it('should produce a valid signature when a seed (32‑byte private key) is supplied', function () {
    // extract the seed (first 32 bytes of the private key)
    const seed = keyPair.privateKey.subarray
      ? keyPair.privateKey.subarray(0, 32)
      : keyPair.privateKey.slice(0, 32);

    const sig = node_forge.ed25519.sign({
      message,
      encoding: 'utf8',
      privateKey: seed
    });

    assert.strictEqual(sig.length, node_forge.ed25519.constants.SIGN_BYTE_LENGTH);

    // The generated signature must verify against the *derived* public key.
    // Derive the public key from the seed‑derived private key pair.
    const derivedKeyPair = node_forge.ed25519.generateKeyPair({ seed });
    const verified = node_forge.ed25519.verify({
      message,
      encoding: 'utf8',
      signature: sig,
      publicKey: derivedKeyPair.publicKey
    });
    assert.strictEqual(verified, true);
  });

  it('should throw TypeError for an invalid privateKey length', function () {
    const badKey = Buffer.alloc(10, 0); // 10 bytes – clearly wrong
    assert.throws(() => {
      node_forge.ed25519.sign({
        message,
        encoding: 'utf8',
        privateKey: badKey
      });
    }, TypeError);
  });

  it('should throw TypeError when message is missing', function () {
    assert.throws(() => {
      node_forge.ed25519.sign({
        privateKey: keyPair.privateKey
      });
    }, TypeError);
  });
});
