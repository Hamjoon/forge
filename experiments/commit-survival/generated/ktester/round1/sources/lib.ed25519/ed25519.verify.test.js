const assert = require('assert');
const node_forge = require('node-forge');

describe('ed25519.verify', function () {
  // shared fixtures
  let keyPair;
  let otherKeyPair;
  const message = 'Hello, world!';
  const baseMessage = message; // used in the verification matrix

  // -----------------------------------------------------------------
  // Global setup – generate key pairs once for the whole suite
  // -----------------------------------------------------------------
  before(function () {
    // generateKeyPair returns {publicKey, privateKey}
    keyPair = node_forge.ed25519.generateKeyPair();
    otherKeyPair = node_forge.ed25519.generateKeyPair();
  });

  // -----------------------------------------------------------------
  // Per‑test hooks – nothing special needed at the moment
  // -----------------------------------------------------------------
  beforeEach(function () {
    // placeholder for future per‑test initialization
  });

  afterEach(function () {
    // placeholder for per‑test cleanup (e.g., zeroing buffers)
  });

  // -----------------------------------------------------------------
  // Global teardown – release references
  // -----------------------------------------------------------------
  after(function () {
    keyPair = null;
    otherKeyPair = null;
  });

  // -----------------------------------------------------------------
  // Test cases
  // -----------------------------------------------------------------
  it('should verify a valid signature', function () {
    const signature = node_forge.ed25519.sign({
      message,
      privateKey: keyPair.privateKey,
      encoding: 'utf8' // required for string messages
    });

    const verified = node_forge.ed25519.verify({
      message,
      signature,
      publicKey: keyPair.publicKey,
      encoding: 'utf8' // <-- added
    });

    assert.strictEqual(verified, true);
  });

  it('should return false for a corrupted signature', function () {
    const signature = node_forge.ed25519.sign({
      message,
      privateKey: keyPair.privateKey,
      encoding: 'utf8'
    });

    // corrupt a single byte
    signature[0] ^= 0xff;

    const verified = node_forge.ed25519.verify({
      message,
      signature,
      publicKey: keyPair.publicKey,
      encoding: 'utf8' // <-- added
    });

    assert.strictEqual(verified, false);
  });

  it('should throw TypeError when signature is missing', function () {
    assert.throws(() => {
      node_forge.ed25519.verify({
        message,
        publicKey: keyPair.publicKey
      });
    }, TypeError);
  });

  it('should throw TypeError when signature length is incorrect', function () {
    const badSig = Buffer.alloc(10); // too short
    assert.throws(() => {
      node_forge.ed25519.verify({
        message,
        signature: badSig,
        publicKey: keyPair.publicKey
      });
    }, TypeError);
  });

  it('should throw TypeError when publicKey length is incorrect', function () {
    const signature = node_forge.ed25519.sign({
      message,
      privateKey: keyPair.privateKey,
      encoding: 'utf8'
    });

    const badPk = Buffer.alloc(10); // too short
    assert.throws(() => {
      node_forge.ed25519.verify({
        message,
        signature,
        publicKey: badPk
      });
    }, TypeError);
  });

  it('should handle the full verification matrix', function () {
    // -----------------------------------------------------------------
    // Prepare reusable artefacts
    // -----------------------------------------------------------------
    const baseSig = node_forge.ed25519.sign({
      message: baseMessage,
      privateKey: keyPair.privateKey,
      encoding: 'utf8'
    });

    const helloMsg = 'hello world';
    const helloSig = node_forge.ed25519.sign({
      message: helloMsg,
      privateKey: keyPair.privateKey,
      encoding: 'utf8'
    });

    // Helper to turn a Buffer into a forge ByteBuffer (binary)
    const toByteBuffer = (buf) => new node_forge.util.ByteBuffer(buf.toString('binary'), 'binary');

    // Mapping from placeholder names used in the JSON to concrete values
    const valueMap = {
      // messages
      msg: baseMessage,
      msgUint8: new Uint8Array(Buffer.from(baseMessage)),
      msgByteBuffer: new node_forge.util.ByteBuffer(baseMessage, 'utf8'),
      helloWorld: helloMsg,
      plainStringMessage: 'plainStringMessage',
      // signatures
      sig: baseSig,
      tamperedSig: (() => {
        const s = Buffer.from(baseSig);
        s[0] ^= 0xff;
        return s;
      })(),
      sigFromString: helloSig,
      sigUint8: new Uint8Array(baseSig),
      sigByteBuffer: toByteBuffer(baseSig),
      validSig: baseSig,
      // public keys
      pk: keyPair.publicKey,
      otherPk: otherKeyPair.publicKey,
      pkUint8: new Uint8Array(keyPair.publicKey),
      pkByteBuffer: toByteBuffer(keyPair.publicKey),
      validPk: keyPair.publicKey,
      // malformed buffers
      shortSig: Buffer.alloc(63), // 63 bytes (one byte short)
      longSig: Buffer.alloc(65),  // 65 bytes (one byte too long)
      shortPk: Buffer.alloc(31),  // 31 bytes (one byte short)
      longPk: Buffer.alloc(33)    // 33 bytes (one byte too long)
    };

    // -----------------------------------------------------------------
    // Test matrix (mirrors the provided JSON)
    // -----------------------------------------------------------------
    const cases = [
      {
        description: 'Valid verification – a message signed with a private key is correctly verified using the matching public key.',
        input: [
          { parameter: 'message', value: 'msg' },
          { parameter: 'signature', value: 'sig' },
          { parameter: 'publicKey', value: 'pk' }
        ],
        expected: true
      },
      {
        description: 'Invalid signature – one byte of a valid signature is altered; verification must fail.',
        input: [
          { parameter: 'message', value: 'msg' },
          { parameter: 'signature', value: 'tamperedSig' },
          { parameter: 'publicKey', value: 'pk' }
        ],
        expected: false
      },
      {
        description: 'Mismatched public key – signature is verified against a different public key; verification must fail.',
        input: [
          { parameter: 'message', value: 'msg' },
          { parameter: 'signature', value: 'sig' },
          { parameter: 'publicKey', value: 'otherPk' }
        ],
        expected: false
      },
      {
        description: 'Signature length error – signature buffer is 63 bytes (one byte short); function should throw a TypeError.',
        input: [
          { parameter: 'message', value: 'msg' },
          { parameter: 'signature', value: 'shortSig' },
          { parameter: 'publicKey', value: 'pk' }
        ],
        expected: 'TypeError'
      },
      {
        description: 'Public key length error – public key buffer is 31 bytes (one byte short); function should throw a TypeError.',
        input: [
          { parameter: 'message', value: 'msg' },
          { parameter: 'signature', value: 'sig' },
          { parameter: 'publicKey', value: 'shortPk' }
        ],
        expected: 'TypeError'
      },
      {
        description: 'Missing signature – the `signature` option is omitted; function should throw a TypeError.',
        input: [
          { parameter: 'message', value: 'msg' },
          { parameter: 'publicKey', value: 'pk' }
        ],
        expected: 'TypeError'
      },
      {
        description: 'String message with explicit UTF‑8 encoding – sign a UTF‑8 string and verify it; result must be true.',
        input: [
          { parameter: 'message', value: 'helloWorld' },
          { parameter: 'signature', value: 'sigFromString' },
          { parameter: 'publicKey', value: 'pk' },
          { parameter: 'encoding', value: 'utf8' }
        ],
        expected: true
      },
      {
        description: 'All inputs supplied as Uint8Array instances – verification must succeed.',
        input: [
          { parameter: 'message', value: 'msgUint8' },
          { parameter: 'signature', value: 'sigUint8' },
          { parameter: 'publicKey', value: 'pkUint8' }
        ],
        expected: true
      },
      {
        description: 'All inputs supplied as forge ByteBuffer instances – verification must succeed.',
        input: [
          { parameter: 'message', value: 'msgByteBuffer' },
          { parameter: 'signature', value: 'sigByteBuffer' },
          { parameter: 'publicKey', value: 'pkByteBuffer' }
        ],
        expected: true
      },
      {
        description: 'Missing message – `options.message` (and `options.md`) are not provided; should throw a TypeError.',
        input: [
          { parameter: 'signature', value: 'validSig' },
          { parameter: 'publicKey', value: 'validPk' }
        ],
        expected: 'TypeError'
      },
      {
        description: 'String message without explicit encoding – should throw a TypeError about missing encoding.',
        input: [
          { parameter: 'message', value: 'plainStringMessage' },
          { parameter: 'signature', value: 'validSig' },
          { parameter: 'publicKey', value: 'validPk' }
        ],
        expected: 'TypeError'
      },
      {
        description: 'Invalid message type – a number is supplied as `options.message`; should throw a TypeError.',
        input: [
          { parameter: 'message', value: 12345 },
          { parameter: 'signature', value: 'validSig' },
          { parameter: 'publicKey', value: 'validPk' }
        ],
        expected: 'TypeError'
      },
      {
        description: 'Signature of unsupported type – a number is supplied as `options.signature`; should throw a TypeError.',
        input: [
          { parameter: 'message', value: 'msg' },
          { parameter: 'signature', value: 98765 },
          { parameter: 'publicKey', value: 'validPk' }
        ],
        expected: 'TypeError'
      },
      {
        description: 'Signature is `null` – passes the undefined check but conversion fails; should throw a TypeError.',
        input: [
          { parameter: 'message', value: 'msg' },
          { parameter: 'signature', value: null },
          { parameter: 'publicKey', value: 'validPk' }
        ],
        expected: 'TypeError'
      },
      {
        description: 'Public key of unsupported type – a number is supplied as `options.publicKey`; should throw a TypeError.',
        input: [
          { parameter: 'message', value: 'msg' },
          { parameter: 'signature', value: 'validSig' },
          { parameter: 'publicKey', value: 55555 }
        ],
        expected: 'TypeError'
      },
      {
        description: 'Public key is `null` – conversion throws a TypeError.',
        input: [
          { parameter: 'message', value: 'msg' },
          { parameter: 'signature', value: 'validSig' },
          { parameter: 'publicKey', value: null }
        ],
        expected: 'TypeError'
      },
      {
        description: 'Signature length too long – a 65‑byte signature triggers the length‑check TypeError.',
        input: [
          { parameter: 'message', value: 'msg' },
          { parameter: 'signature', value: 'longSig' },
          { parameter: 'publicKey', value: 'validPk' }
        ],
        expected: 'TypeError'
      },
      {
        description: 'Public key length too long – a 33‑byte public key triggers the length‑check TypeError.',
        input: [
          { parameter: 'message', value: 'msg' },
          { parameter: 'signature', value: 'validSig' },
          { parameter: 'publicKey', value: 'longPk' }
        ],
        expected: 'TypeError'
      }
    ];

    // -----------------------------------------------------------------
    // Execute each case
    // -----------------------------------------------------------------
    cases.forEach(({ description, input, expected }) => {
      // Build the options object expected by ed25519.verify
      const opts = {};

      input.forEach(({ parameter, value }) => {
        // Resolve the placeholder to a concrete value (or use the literal if not a placeholder)
        if (Object.prototype.hasOwnProperty.call(valueMap, value)) {
          opts[parameter] = valueMap[value];
        } else {
          // literals such as numbers, null, or raw strings that are not placeholders
          opts[parameter] = value;
        }
      });

      // For cases where we expect a boolean result, ensure string messages have an encoding.
      if (expected === true || expected === false) {
        if (typeof opts.message === 'string' && !opts.encoding) {
          opts.encoding = 'utf8';
        }
      }

      // Run the assertion based on the expected outcome
      if (expected === true || expected === false) {
        const result = node_forge.ed25519.verify(opts);
        assert.strictEqual(
          result,
          expected,
          `Unexpected verification result for case: "${description}"`
        );
      } else {
        // Expected a TypeError (or any subclass)
        assert.throws(
          () => node_forge.ed25519.verify(opts),
          TypeError,
          `Expected TypeError for case: "${description}"`
        );
      }
    });
  });
});
