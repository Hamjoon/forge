const assert = require('assert');
const node_forge = require('node-forge');
const crypto = require('crypto');

function toBinaryString(buf) {
  // Convert a Buffer to a binary string (each byte as a character)
  return buf.toString('binary');
}

describe('ed25519.verify', function () {
  // Variables that will be reused across tests
  let keyPair;
  let message;
  let signature;      // signature for the long message
  let testSignature;  // signature for the short test message ("test")
  let emptySignature; // signature of an empty message
  let pkStr;          // binary string version of public key

  // Deterministic test fixtures
  const testMsg = Buffer.from('test', 'utf8'); // used in many helper tests

  // Generate a deterministic key pair and signatures once for the suite
  before(function () {
    // Use a fixed seed so the test is reproducible
    const seed = Buffer.alloc(node_forge.ed25519.constants.SEED_BYTE_LENGTH, 0x01);
    keyPair = node_forge.ed25519.generateKeyPair({ seed });

    // Signature for a longer message (used by many generic tests)
    message = Buffer.from('The quick brown fox jumps over the lazy dog', 'utf8');
    signature = node_forge.ed25519.sign({
      message,
      privateKey: keyPair.privateKey
    });

    // Signature for the short "test" message (used by type‑flexibility tests)
    testSignature = node_forge.ed25519.sign({
      message: testMsg,
      privateKey: keyPair.privateKey
    });

    // Helper fixtures
    emptySignature = node_forge.ed25519.sign({
      message: Buffer.alloc(0),
      privateKey: keyPair.privateKey
    });
    pkStr = toBinaryString(keyPair.publicKey);
  });

  after(function () {
    // Clean up references
    keyPair = null;
    message = null;
    signature = null;
    testSignature = null;
    emptySignature = null;
  });

  it('should return true for a valid signature', function () {
    const result = node_forge.ed25519.verify({
      message,
      signature,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(result, true);
  });

  it('should return false for an invalid signature', function () {
    // Corrupt one byte of the signature
    const badSig = Buffer.from(signature);
    badSig[0] ^= 0xff; // flip bits

    const result = node_forge.ed25519.verify({
      message,
      signature: badSig,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(result, false);
  });

  it('should throw TypeError when signature is missing', function () {
    assert.throws(() => {
      node_forge.ed25519.verify({
        message,
        // signature omitted on purpose
        publicKey: keyPair.publicKey
      });
    }, TypeError);
  });

  it('should throw TypeError when signature length is incorrect', function () {
    const shortSig = Buffer.alloc(10); // too short
    assert.throws(() => {
      node_forge.ed25519.verify({
        message,
        signature: shortSig,
        publicKey: keyPair.publicKey
      });
    }, TypeError);
  });

  it('should throw TypeError when publicKey length is incorrect', function () {
    const shortKey = Buffer.alloc(10);
    assert.throws(() => {
      node_forge.ed25519.verify({
        message,
        signature,
        publicKey: shortKey
      });
    }, TypeError);
  });

  it('throws when signature is null/undefined', function () {
    assert.throws(() => {
      node_forge.ed25519.verify({
        // use a valid Buffer message so the error originates from the signature check
        message: Buffer.alloc(0),
        signature: null,
        publicKey: keyPair.publicKey
      });
    }, TypeError);
  });

  it('throws when signature length is not 64 bytes (63 bytes)', function () {
    const sig63 = Buffer.alloc(63);
    assert.throws(() => {
      node_forge.ed25519.verify({
        message: Buffer.alloc(0),
        signature: sig63,
        publicKey: keyPair.publicKey
      });
    }, /"options.signature" must have a byte length of 64/);
  });

  it('throws when publicKey length is not 32 bytes (31 bytes)', function () {
    const pk31 = Buffer.alloc(31);
    assert.throws(() => {
      node_forge.ed25519.verify({
        message: Buffer.alloc(0),
        signature,
        publicKey: pk31
      });
    }, /"options.publicKey" must have a byte length of 32/);
  });

  it('throws when neither message nor md is supplied', function () {
    assert.throws(() => {
      node_forge.ed25519.verify({
        signature,
        publicKey: keyPair.publicKey
      });
    }, /"options.message" or "options\.md" not specified/);
  });

  it('throws when signature is a number', function () {
    assert.throws(() => {
      node_forge.ed25519.verify({
        message: Buffer.alloc(0),
        signature: 123,
        publicKey: keyPair.publicKey
      });
    }, TypeError);
  });

  it('throws when publicKey is a boolean', function () {
    assert.throws(() => {
      node_forge.ed25519.verify({
        message: Buffer.alloc(0),
        signature,
        publicKey: true
      });
    }, TypeError);
  });

  it('throws when a string message is supplied without encoding', function () {
    assert.throws(() => {
      node_forge.ed25519.verify({
        message: 'test',
        signature,
        publicKey: keyPair.publicKey
      });
    }, /"options\.encoding" must be "binary" or "utf8"/);
  });

  it('throws when message is an unsupported object', function () {
    assert.throws(() => {
      node_forge.ed25519.verify({
        message: { foo: 'bar' },
        signature,
        publicKey: keyPair.publicKey
      });
    }, /"options.message" must be a node\.js Buffer/);
  });

  it('throws when signature is 65 bytes long', function () {
    const sig65 = Buffer.alloc(65);
    assert.throws(() => {
      node_forge.ed25519.verify({
        message: Buffer.alloc(0),
        signature: sig65,
        publicKey: keyPair.publicKey
      });
    }, /"options.signature" must have a byte length of 64/);
  });

  it('throws when publicKey is 33 bytes long', function () {
    const pk33 = Buffer.alloc(33);
    assert.throws(() => {
      node_forge.ed25519.verify({
        message: Buffer.alloc(0),
        signature,
        publicKey: pk33
      });
    }, /"options.publicKey" must have a byte length of 32/);
  });

  it('accepts a Uint8Array as the message', function () {
    const msgUint8 = new Uint8Array(testMsg);
    const result = node_forge.ed25519.verify({
      message: msgUint8,
      signature: testSignature,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(result, true);
  });

  it('accepts a Node.js Buffer as the message', function () {
    const result = node_forge.ed25519.verify({
      message: testMsg,
      signature: testSignature,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(result, true);
  });

  it('accepts a forge ByteBuffer as the message', function () {
    const bb = new node_forge.util.ByteBuffer(testMsg);
    const result = node_forge.ed25519.verify({
      message: bb,
      signature: testSignature,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(result, true);
  });

  it('verifies a signature over an empty (zero‑length) message', function () {
    const result = node_forge.ed25519.verify({
      message: Buffer.alloc(0),
      signature: emptySignature,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(result, true);
  });

  it('accepts a binary string as the signature', function () {
    const sigStr = toBinaryString(testSignature);
    const result = node_forge.ed25519.verify({
      message: testMsg,
      signature: sigStr,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(result, true);
  });

  it('accepts a Uint8Array as the signature', function () {
    const sigUint8 = new Uint8Array(testSignature);
    const result = node_forge.ed25519.verify({
      message: testMsg,
      signature: sigUint8,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(result, true);
  });

  it('accepts a Node.js Buffer as the signature', function () {
    const result = node_forge.ed25519.verify({
      message: testMsg,
      signature: testSignature,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(result, true);
  });

  it('accepts a binary string as the public key', function () {
    const result = node_forge.ed25519.verify({
      message: testMsg,
      signature: testSignature,
      publicKey: pkStr
    });
    assert.strictEqual(result, true);
  });

  it('accepts a Uint8Array as the public key', function () {
    const pkUint8 = new Uint8Array(keyPair.publicKey);
    const result = node_forge.ed25519.verify({
      message: testMsg,
      signature: testSignature,
      publicKey: pkUint8
    });
    assert.strictEqual(result, true);
  });

  it('accepts a Node.js Buffer as the public key', function () {
    const result = node_forge.ed25519.verify({
      message: testMsg,
      signature: testSignature,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(result, true);
  });

  it('accepts a forge ByteBuffer as the public key', function () {
    const pkBB = new node_forge.util.ByteBuffer(keyPair.publicKey);
    const result = node_forge.ed25519.verify({
      message: testMsg,
      signature: testSignature,
      publicKey: pkBB
    });
    assert.strictEqual(result, true);
  });

  it('verifies a signature generated by the matching private key', function () {
    const result = node_forge.ed25519.verify({
      message,
      signature,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(result, true);
  });

  it('returns false for a zero‑filled signature', function () {
    const zeroSig = Buffer.alloc(node_forge.ed25519.constants.SIGN_BYTE_LENGTH, 0);
    const result = node_forge.ed25519.verify({
      message,
      signature: zeroSig,
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(result, false);
  });

  it('returns false when the public key does not match the signing key', function () {
    const randomPk = crypto.randomBytes(node_forge.ed25519.constants.PUBLIC_KEY_BYTE_LENGTH);
    const result = node_forge.ed25519.verify({
      message,
      signature,
      publicKey: randomPk
    });
    assert.strictEqual(result, false);
  });

  it('returns false when the signature is for a different message', function () {
    const otherMsg = Buffer.from('A completely different message', 'utf8');
    const result = node_forge.ed25519.verify({
      message: otherMsg,
      signature, // still the signature of the original `message`
      publicKey: keyPair.publicKey
    });
    assert.strictEqual(result, false);
  });

  it('throws when publicKey is omitted (message present)', function () {
    assert.throws(() => {
      node_forge.ed25519.verify({
        message,
        signature
        // publicKey missing
      });
    });
  });
});
