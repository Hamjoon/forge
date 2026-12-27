const assert = require('assert');
const node_forge = require('node-forge');

// Helper to create Uint8Array from a plain array of numbers
const toUint8 = (arr) => Uint8Array.from(arr);

describe('ed25519.sign', function () {
  // No special global setup needed
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should sign a message with a full 64‑byte private key and verify correctly', function () {
    const { publicKey, privateKey } = node_forge.ed25519.generateKeyPair();
    const message = 'The quick brown fox jumps over the lazy dog';

    const signature = node_forge.ed25519.sign({
      message: message,
      encoding: 'utf8',          // <-- required when message is a string
      privateKey: privateKey
    });

    // signature must be 64 bytes
    assert.strictEqual(
      signature.length,
      node_forge.ed25519.constants.SIGN_BYTE_LENGTH
    );

    const verified = node_forge.ed25519.verify({
      message: message,
      encoding: 'utf8',          // <-- keep encoding consistent for verification
      signature: signature,
      publicKey: publicKey
    });

    assert.strictEqual(verified, true);
  });

  it('should sign a message when given only the 32‑byte seed (private key)', function () {
    // generate a key pair, then extract the seed (first 32 bytes)
    const { privateKey, publicKey } = node_forge.ed25519.generateKeyPair();
    const seed = privateKey.subarray(0, node_forge.ed25519.constants.SEED_BYTE_LENGTH);
    const message = Buffer.from('seed‑based signing');

    const signature = node_forge.ed25519.sign({
      message: message,
      privateKey: seed
    });

    assert.strictEqual(
      signature.length,
      node_forge.ed25519.constants.SIGN_BYTE_LENGTH
    );

    const verified = node_forge.ed25519.verify({
      message: message,
      signature: signature,
      publicKey: publicKey
    });

    assert.strictEqual(verified, true);
  });

  it('should throw TypeError if privateKey length is invalid', function () {
    const badKey = Buffer.alloc(10); // too short
    const message = 'invalid key test';

    assert.throws(() => {
      node_forge.ed25519.sign({
        message: message,
        privateKey: badKey
      });
    }, TypeError);
  });

  it('should throw TypeError when message is missing', function () {
    const { privateKey } = node_forge.ed25519.generateKeyPair();

    assert.throws(() => {
      node_forge.ed25519.sign({
        // no message or md supplied
        privateKey: privateKey
      });
    }, TypeError);
  });

  it('signs a UTF‑8 byte‑array message using a full 64‑byte private key', function () {
    // generate a fresh key pair
    const { publicKey, privateKey } = node_forge.ed25519.generateKeyPair();

    // message as an array of numbers (same as the JSON test)
    const msgBytes = toUint8([
      72, 101, 108, 108, 111, 44, 32, 87, 111, 114, 108, 100, 33 // "Hello, World!"
    ]);

    const signature = node_forge.ed25519.sign({
      message: msgBytes,
      privateKey: privateKey
    });

    // signature must be exactly 64 bytes
    assert.strictEqual(
      signature.length,
      node_forge.ed25519.constants.SIGN_BYTE_LENGTH,
      'Signature length should be 64 bytes'
    );

    // verification must succeed
    const verified = node_forge.ed25519.verify({
      message: msgBytes,
      signature: signature,
      publicKey: publicKey
    });
    assert.strictEqual(verified, true, 'Signature should verify correctly');
  });

  it('signs using a 32‑byte seed and verifies with the derived public key', function () {
    // 32‑byte seed of all zeros (as in the JSON test)
    const seed = new Uint8Array(node_forge.ed25519.constants.SEED_BYTE_LENGTH);
    const message = toUint8([1, 2, 3, 4, 5]);

    const signature = node_forge.ed25519.sign({
      message: message,
      privateKey: seed
    });

    assert.strictEqual(
      signature.length,
      node_forge.ed25519.constants.SIGN_BYTE_LENGTH,
      'Signature length should be 64 bytes'
    );

    // Derive the public key from the same seed
    const { publicKey } = node_forge.ed25519.generateKeyPair({ seed: seed });

    const verified = node_forge.ed25519.verify({
      message: message,
      signature: signature,
      publicKey: publicKey
    });
    assert.strictEqual(verified, true, 'Signature from seed should verify');
  });

  it('produces a valid signature for an empty Uint8Array message', function () {
    const { publicKey, privateKey } = node_forge.ed25519.generateKeyPair();
    const emptyMsg = new Uint8Array(0);

    const signature = node_forge.ed25519.sign({
      message: emptyMsg,
      privateKey: privateKey
    });

    assert.strictEqual(
      signature.length,
      node_forge.ed25519.constants.SIGN_BYTE_LENGTH,
      'Signature length should be 64 bytes for empty message'
    );

    const verified = node_forge.ed25519.verify({
      message: emptyMsg,
      signature: signature,
      publicKey: publicKey
    });
    assert.strictEqual(verified, true, 'Empty‑message signature should verify');
  });

  it('throws TypeError when privateKey is omitted', function () {
    const { publicKey } = node_forge.ed25519.generateKeyPair(); // only to have a key pair available
    const message = toUint8([0, 1, 2]);

    assert.throws(() => {
      node_forge.ed25519.sign({
        message: message
        // privateKey missing
      });
    }, TypeError);
  });

  it('throws TypeError for privateKey of invalid length', function () {
    const badKey = new Uint8Array([1, 2, 3, 4, 5]); // 5 bytes
    const message = toUint8([10, 20, 30]);

    assert.throws(() => {
      node_forge.ed25519.sign({
        message: message,
        privateKey: badKey
      });
    }, TypeError);
  });

  it('throws TypeError when message is missing', function () {
    const { privateKey } = node_forge.ed25519.generateKeyPair();

    assert.throws(() => {
      node_forge.ed25519.sign({
        // no message or md
        privateKey: privateKey
      });
    }, TypeError);
  });

  it('signs a UTF‑8 string message when encoding is provided', function () {
    const { publicKey, privateKey } = node_forge.ed25519.generateKeyPair();

    const signature = node_forge.ed25519.sign({
      message: 'Test string',
      encoding: 'utf8',
      privateKey: privateKey
    });

    assert.strictEqual(
      signature.length,
      node_forge.ed25519.constants.SIGN_BYTE_LENGTH,
      'Signature length should be 64 bytes for string message'
    );

    const verified = node_forge.ed25519.verify({
      message: 'Test string',
      encoding: 'utf8',
      signature: signature,
      publicKey: publicKey
    });
    assert.strictEqual(verified, true, 'String‑message signature should verify');
  });

  it('throws TypeError when privateKey is a string without an encoding field', function () {
    const message = toUint8([1, 2, 3]);

    assert.throws(() => {
      node_forge.ed25519.sign({
        message: message,
        privateKey: 'INVALID_PRIVATE_KEY_STRING' // no encoding supplied
      });
    }, TypeError);
  });

  it('throws TypeError when message is a string but encoding is omitted', function () {
    const { publicKey } = node_forge.ed25519.generateKeyPair(); // publicKey just to have a variable
    const privateKey = new Uint8Array(33); // length is irrelevant; error occurs first

    assert.throws(() => {
      node_forge.ed25519.sign({
        message: 'plain text message', // no encoding
        privateKey: privateKey
      });
    }, TypeError);
  });

  it('throws TypeError when message is a number', function () {
    const { privateKey } = node_forge.ed25519.generateKeyPair();

    assert.throws(() => {
      node_forge.ed25519.sign({
        message: 12345, // invalid type
        privateKey: privateKey
      });
    }, TypeError);
  });

  it('throws TypeError when privateKey is an object', function () {
    const message = toUint8([0, 1, 2]);

    assert.throws(() => {
      node_forge.ed25519.sign({
        message: message,
        privateKey: { invalid: true }
      });
    }, TypeError);
  });

  it('throws TypeError when a string privateKey decodes to an invalid length', function () {
    const message = toUint8([10, 20, 30]);

    assert.throws(() => {
      node_forge.ed25519.sign({
        message: message,
        privateKey: 'short', // length 5 when decoded as binary
        encoding: 'binary'
      });
    }, TypeError);
  });
});
