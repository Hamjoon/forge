const assert = require('assert');
const node_forge = require('node-forge');

describe('ed25519.publicKeyFromPrivateKey', function () {
  // Holds a freshly‑generated key pair for each test
  let keyPair;

  // -------------------------------------------------------------------------
  // Lifecycle hooks
  // -------------------------------------------------------------------------
  before(function () {
    // No global one‑time setup required for this suite.
  });

  beforeEach(function () {
    // Generate a new key pair before each test so the tests are isolated.
    // The function returns native Buffers (or Uint8Array when running in a
    // browser). In Node these are Uint8Array instances, which is fine for our
    // assertions.
    keyPair = node_forge.ed25519.generateKeyPair();
  });

  afterEach(function () {
    // Clear the reference – helps the garbage collector in long test runs.
    keyPair = null;
  });

  after(function () {
    // No global teardown needed.
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------
  it('should correctly derive the public key from a valid private key (Buffer)', function () {
    const derivedPub = node_forge.ed25519.publicKeyFromPrivateKey({
      privateKey: keyPair.privateKey // Uint8Array (64 bytes)
    });
    // The derived key must be identical to the one returned by generateKeyPair
    assert.deepStrictEqual(derivedPub, keyPair.publicKey);
  });

  it('should correctly derive the public key from a valid private key (Uint8Array)', function () {
    // Convert the Uint8Array to a Uint8Array explicitly (no-op) to ensure the
    // function works with both types.
    const privUint8 = new Uint8Array(keyPair.privateKey);
    const derivedPub = node_forge.ed25519.publicKeyFromPrivateKey({
      privateKey: privUint8
    });
    assert.deepStrictEqual(derivedPub, keyPair.publicKey);
  });

  it('should throw a TypeError when the private key length is not 64 bytes', function () {
    // Use a 32‑byte seed (valid for other functions but not for this one)
    const shortKey = node_forge.random.getBytesSync(
      node_forge.ed25519.constants.SEED_BYTE_LENGTH
    );
    assert.throws(() => {
      node_forge.ed25519.publicKeyFromPrivateKey({ privateKey: shortKey });
    }, TypeError);
  });

  it('should throw a TypeError when the private key is a plain string without encoding', function () {
    // Passing a string without specifying the encoding triggers the internal
    // validation in `messageToNativeBuffer`, which results in a TypeError.
    const badKey = 'not-a-binary-key';
    assert.throws(() => {
      node_forge.ed25519.publicKeyFromPrivateKey({ privateKey: badKey });
    }, TypeError);
  });
});
