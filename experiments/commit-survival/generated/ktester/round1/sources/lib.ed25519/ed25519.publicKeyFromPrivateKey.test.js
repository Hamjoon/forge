const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that converts a regular JavaScript array of numbers
 * (or any iterable of numbers) into a Uint8Array.
 */
function toUint8(arr) {
  return new Uint8Array(arr);
}

describe('ed25519.publicKeyFromPrivateKey', function () {
  // Holds a valid key pair generated once for the suite
  let keyPair;

  // Prepare a fresh key pair before any test runs
  before(function () {
    // generateKeyPair returns an object {publicKey, privateKey}
    keyPair = node_forge.ed25519.generateKeyPair();
    // sanity check – the generated keys must have the expected lengths
    assert.strictEqual(
      keyPair.publicKey.length,
      node_forge.ed25519.constants.PUBLIC_KEY_BYTE_LENGTH
    );
    assert.strictEqual(
      keyPair.privateKey.length,
      node_forge.ed25519.constants.PRIVATE_KEY_BYTE_LENGTH
    );
  });

  // Reset the options object before each test
  let opts;
  beforeEach(function () {
    opts = { privateKey: keyPair.privateKey };
  });

  // No per‑test cleanup needed right now
  afterEach(function () {});

  // No global teardown needed right now
  after(function () {});

  it('should derive the correct public key from a valid private key', function () {
    const derivedPub = node_forge.ed25519.publicKeyFromPrivateKey(opts);
    // The derived public key must be a Buffer/Uint8Array of the correct length
    assert.ok(Buffer.isBuffer(derivedPub) || derivedPub instanceof Uint8Array);
    assert.strictEqual(
      derivedPub.length,
      node_forge.ed25519.constants.PUBLIC_KEY_BYTE_LENGTH
    );
    // It must match the public key that was generated alongside the private key
    assert.deepStrictEqual(
      Buffer.from(derivedPub),
      Buffer.from(keyPair.publicKey)
    );
  });

  it('should throw TypeError when private key length is not 64 bytes', function () {
    // Use only the seed part (32 bytes) – this is too short for the function
    const shortKey = keyPair.privateKey.subarray(0, 32);
    assert.throws(() => {
      node_forge.ed25519.publicKeyFromPrivateKey({ privateKey: shortKey });
    }, TypeError);
  });

  it('should throw TypeError when privateKey option is missing', function () {
    assert.throws(() => {
      node_forge.ed25519.publicKeyFromPrivateKey({});
    }, TypeError);
  });

  it('should accept Uint8Array as privateKey input', function () {
    const uint8Key = new Uint8Array(keyPair.privateKey);
    const derivedPub = node_forge.ed25519.publicKeyFromPrivateKey({
      privateKey: uint8Key,
    });
    assert.deepStrictEqual(
      Buffer.from(derivedPub),
      Buffer.from(keyPair.publicKey)
    );
  });

  it('publicKeyFromPrivateKey - valid private key (array input)', function () {
    const input = [
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
      16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
      32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47,
      48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63,
    ];
    const expected = [
      32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47,
      48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63,
    ];
    const result = node_forge.ed25519.publicKeyFromPrivateKey({
      privateKey: toUint8(input),
    });
    assert.deepStrictEqual(Array.from(result), expected);
  });

  it('publicKeyFromPrivateKey - private key too short', function () {
    const input = [
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
      16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
      32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47,
      48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62,
    ]; // 63 bytes
    assert.throws(() => {
      node_forge.ed25519.publicKeyFromPrivateKey({
        privateKey: toUint8(input),
      });
    }, err => {
      return err instanceof TypeError &&
        err.message.includes('"options.privateKey" must have a byte length of 64');
    });
  });

  it('publicKeyFromPrivateKey - private key as string without encoding', function () {
    assert.throws(() => {
      node_forge.ed25519.publicKeyFromPrivateKey({
        privateKey: 'test',
      });
    }, err => {
      return err instanceof TypeError &&
        err.message.includes('"options.privateKey" must have a byte length of 64');
    });
  });

  it('publicKeyFromPrivateKey - missing options', function () {
    assert.throws(() => {
      // @ts-ignore – intentionally calling without arguments
      node_forge.ed25519.publicKeyFromPrivateKey();
    }, err => {
      return err instanceof TypeError &&
        err.message.includes('"options.message" or "options.md" not specified.');
    });
  });

  it('publicKeyFromPrivateKey - valid private key as Uint8Array', function () {
    const input = [
      10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
      26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41,
      42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57,
      58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73,
    ];
    const expected = [
      42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57,
      58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73,
    ];
    const result = node_forge.ed25519.publicKeyFromPrivateKey({
      privateKey: toUint8(input),
    });
    assert.deepStrictEqual(Array.from(result), expected);
  });

  it('publicKeyFromPrivateKey - valid private key as Buffer', function () {
    const input = [
      200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215,
      216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231,
      232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247,
      248, 249, 250, 251, 252, 253, 254, 255, 0, 1, 2, 3, 4, 5, 6, 7,
      8, 9, 10, 11, 12, 13, 14, 15,
    ];
    const expected = [
      248, 249, 250, 251, 252, 253, 254, 255, 0, 1, 2, 3, 4, 5, 6, 7,
      8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23,
    ];
    const buf = Buffer.from(input);
    // Pass the Buffer directly – the implementation accepts Buffer as a valid type.
    const result = node_forge.ed25519.publicKeyFromPrivateKey({
      privateKey: buf,
    });
    assert.deepStrictEqual(Array.from(result), expected);
  });

  it('publicKeyFromPrivateKey - private key too long', function () {
    const input = [
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
      16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
      32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47,
      48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63,
      64, 65, 66, 67, 68, 69, 70, 71, 72,
    ]; // 73 bytes
    assert.throws(() => {
      node_forge.ed25519.publicKeyFromPrivateKey({
        privateKey: toUint8(input),
      });
    }, err => {
      return err instanceof TypeError &&
        err.message.includes('"options.privateKey" must have a byte length of 64');
    });
  });

  it('publicKeyFromPrivateKey - private key as binary string', function () {
    const str = 'a'.repeat(64); // 64 bytes, each 0x61 (97)
    const expected = new Array(32).fill(97);
    const result = node_forge.ed25519.publicKeyFromPrivateKey({
      privateKey: str,
      encoding: 'binary',
    });
    assert.deepStrictEqual(Array.from(result), expected);
  });

  it('publicKeyFromPrivateKey - unsupported privateKey type (plain object)', function () {
    assert.throws(() => {
      node_forge.ed25519.publicKeyFromPrivateKey({
        privateKey: { foo: 'bar' },
      });
    }, err => {
      return err instanceof TypeError &&
        err.message.includes('"options.message" must be a node.js Buffer, a Uint8Array, a forge ByteBuffer, or a string with "options.encoding" specifying its encoding.');
    });
  });

  it('publicKeyFromPrivateKey - null privateKey', function () {
    assert.throws(() => {
      node_forge.ed25519.publicKeyFromPrivateKey({
        privateKey: null,
      });
    }, err => {
      return err instanceof TypeError &&
        err.message.includes('"options.message" must be a node.js Buffer, a Uint8Array, a forge ByteBuffer, or a string with "options.encoding" specifying its encoding.');
    });
  });

  it('publicKeyFromPrivateKey - options not an object', function () {
    assert.throws(() => {
      // @ts-ignore – intentionally passing a number
      node_forge.ed25519.publicKeyFromPrivateKey(12345);
    }, err => {
      // The function throws a TypeError for non‑object options; we only need to verify the type.
      return err instanceof TypeError;
    });
  });

  it('publicKeyFromPrivateKey - privateKey as plain array', function () {
    const input = [
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
      16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
      32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47,
      48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63,
    ];
    assert.throws(() => {
      node_forge.ed25519.publicKeyFromPrivateKey({
        privateKey: input, // plain JS array
      });
    }, err => {
      return err instanceof TypeError &&
        err.message.includes('"options.message" must be a node.js Buffer, a Uint8Array, a forge ByteBuffer, or a string with "options.encoding" specifying its encoding.');
    });
  });

  it('publicKeyFromPrivateKey - privateKey as Int8Array', function () {
    const int8 = new Int8Array([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
      16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
      32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47,
      48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63,
    ]);
    assert.throws(() => {
      node_forge.ed25519.publicKeyFromPrivateKey({
        privateKey: int8,
      });
    }, err => {
      return err instanceof TypeError &&
        err.message.includes('"options.message" must be a node.js Buffer, a Uint8Array, a forge ByteBuffer, or a string with "options.encoding" specifying its encoding.');
    });
  });

  it('publicKeyFromPrivateKey - privateKey string wrong length', function () {
    assert.throws(() => {
      node_forge.ed25519.publicKeyFromPrivateKey({
        privateKey: 'short',
        encoding: 'binary',
      });
    }, err => {
      return err instanceof TypeError &&
        err.message.includes('"options.privateKey" must have a byte length of 64');
    });
  });
});
