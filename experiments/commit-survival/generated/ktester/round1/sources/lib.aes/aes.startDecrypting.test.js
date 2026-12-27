const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to convert a hex string (optionally prefixed with "0x") to a
 * forge byte string.
 *
 * node-forge provides util.hexToBytes which expects a plain hex string
 * without the "0x" prefix.
 */
function hexToBytes(hex) {
  // Strip optional "0x" prefix and any surrounding whitespace
  const cleanHex = (hex || '').replace(/^0x/, '').trim();
  return node_forge.util.hexToBytes(cleanHex);
}

/* -------------------------------------------------------------------------
 * Global variables used to restore spied‑on methods after each test.
 * ------------------------------------------------------------------------- */
let originalCreateDecipher = null;
let originalCreateCipher = null;

describe('aes.startDecrypting', function () {
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {
    // Restore any spied‑on methods to avoid cross‑test contamination
    if (originalCreateDecipher) {
      node_forge.cipher.createDecipher = originalCreateDecipher;
      originalCreateDecipher = null;
    }
    if (originalCreateCipher) {
      node_forge.cipher.createCipher = originalCreateCipher;
      originalCreateCipher = null;
    }
  });
  after(function () {});

  it('should decrypt data encrypted with the modern API', function () {
    // ----- Arrange ---------------------------------------------------------
    const key = node_forge.random.getBytesSync(16);
    const iv = node_forge.random.getBytesSync(16);
    const plaintext = 'The quick brown fox jumps over the lazy dog';
    const plainBuf = node_forge.util.createBuffer(plaintext, 'utf8');

    // ----- Act: encrypt with the modern API ---------------------------------
    const encryptCipher = node_forge.cipher.createCipher('AES-CBC', key);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(plainBuf);
    encryptCipher.finish();
    const encryptedBytes = encryptCipher.output.getBytes();

    // ----- Act: decrypt with the deprecated startDecrypting -----------------
    const decryptCipher = node_forge.aes.startDecrypting(key, iv, null, 'CBC');
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    decryptCipher.finish();
    const decrypted = decryptCipher.output.getBytes();

    // ----- Assert -----------------------------------------------------------
    assert.strictEqual(decrypted, plaintext);
    assert.ok(decryptCipher.output, 'cipher should have an output buffer');
    assert.strictEqual(typeof decryptCipher.update, 'function');
    assert.strictEqual(typeof decryptCipher.finish, 'function');
  });

  it('basic flow with default mode (CBC)', function () {
    // Arrange
    const key = hexToBytes('0x00112233445566778899aabbccddeeff');
    const iv = hexToBytes('0x0102030405060708090a0b0c0d0e0f10');

    // Spy on createDecipher
    const calls = [];
    originalCreateDecipher = node_forge.cipher.createDecipher;
    node_forge.cipher.createDecipher = function (algorithm, suppliedKey) {
      calls.push({ algorithm, suppliedKey });
      // return a minimal mock cipher
      return {
        start: function (ivArg, options) {
          // node-forge passes a single options object (containing iv & output)
          // but older versions passed (iv, options). Handle both.
          if (options === undefined) {
            // single‑argument form
            this._startedOptions = ivArg || {};
            this._startedIv = this._startedOptions.iv;
          } else {
            // two‑argument form
            this._startedIv = ivArg;
            this._startedOptions = options || {};
          }
        },
        update: function () {},
        finish: function () {}
      };
    };

    // Act
    const cipher = node_forge.aes.startDecrypting(key, iv, null, null);

    // Assert
    assert.strictEqual(calls.length, 1, 'createDecipher should be called once');
    assert.strictEqual(calls[0].algorithm, 'AES-CBC', 'algorithm name should be AES-CBC');
    assert.strictEqual(calls[0].suppliedKey, key, 'key should be passed through');

    // The mock cipher's start should have been invoked with the iv and
    // options.output === null
    assert.deepStrictEqual(cipher._startedOptions.iv, iv, 'iv should be forwarded to start');
    assert.strictEqual(cipher._startedOptions.output, null, 'output option should be null');
  });

  it('custom mode (lower‑case) and explicit output buffer', function () {
    const key = hexToBytes('0x00112233445566778899aabbccddeeff');
    const iv = hexToBytes('0x0f0e0d0c0b0a09080706050403020100');
    const outputBuffer = node_forge.util.createBuffer();

    const calls = [];
    originalCreateDecipher = node_forge.cipher.createDecipher;
    node_forge.cipher.createDecipher = function (algorithm, suppliedKey) {
      calls.push({ algorithm, suppliedKey });
      return {
        start: function (ivArg, options) {
          if (options === undefined) {
            this._startedOptions = ivArg || {};
            this._startedIv = this._startedOptions.iv;
          } else {
            this._startedIv = ivArg;
            this._startedOptions = options || {};
          }
        },
        update: function () {},
        finish: function () {}
      };
    };

    const cipher = node_forge.aes.startDecrypting(key, iv, outputBuffer, 'cfb');

    // Verify algorithm name and mode handling
    assert.strictEqual(calls.length, 1);
    assert.strictEqual(calls[0].algorithm, 'AES-CFB');
    // start should receive iv and options where output is the buffer we passed
    assert.deepStrictEqual(cipher._startedOptions.iv, iv);
    assert.strictEqual(cipher._startedOptions.output, outputBuffer);
  });

  it('iv supplied as a forge.util.ByteBuffer instance', function () {
    const key = hexToBytes('0x00112233445566778899aabbccddeeff');
    const ivBuffer = node_forge.util.createBuffer(); // empty buffer mock
    const calls = [];

    originalCreateDecipher = node_forge.cipher.createDecipher;
    node_forge.cipher.createDecipher = function (algorithm, suppliedKey) {
      calls.push({ algorithm });
      return {
        start: function (ivArg, options) {
          if (options === undefined) {
            this._startedOptions = ivArg || {};
            this._startedIv = this._startedOptions.iv;
          } else {
            this._startedIv = ivArg;
            this._startedOptions = options || {};
          }
        },
        update: function () {},
        finish: function () {}
      };
    };

    const cipher = node_forge.aes.startDecrypting(key, ivBuffer, null, 'OFB');

    assert.strictEqual(calls[0].algorithm, 'AES-OFB');
    // iv should be the exact same object we passed
    assert.strictEqual(cipher._startedOptions.iv, ivBuffer);
    assert.strictEqual(cipher._startedOptions.output, null);
  });

  it('verify decrypt flag propagation (createDecipher vs createCipher)', function () {
    const key = hexToBytes('0x00112233445566778899aabbccddeeff');
    const iv = hexToBytes('0x11223344556677889900aabbccddeeff');

    const decCalls = [];
    const encCalls = [];

    // Spy on both factory methods
    originalCreateDecipher = node_forge.cipher.createDecipher;
    originalCreateCipher = node_forge.cipher.createCipher;

    node_forge.cipher.createDecipher = function (algorithm, suppliedKey) {
      decCalls.push({ algorithm, suppliedKey });
      return {
        start: function () {},
        update: function () {},
        finish: function () {}
      };
    };
    node_forge.cipher.createCipher = function (algorithm, suppliedKey) {
      encCalls.push({ algorithm, suppliedKey });
      return {
        start: function () {},
        update: function () {},
        finish: function () {}
      };
    };

    node_forge.aes.startDecrypting(key, iv, null, 'GCM');

    // Only createDecipher should have been called
    assert.strictEqual(decCalls.length, 1, 'createDecipher must be called once');
    assert.strictEqual(decCalls[0].algorithm, 'AES-GCM');
    assert.strictEqual(encCalls.length, 0, 'createCipher must not be called');
  });

  it('invalid mode type (non‑string) throws TypeError', function () {
    const key = hexToBytes('0x00112233445566778899aabbccddeeff');
    const iv = hexToBytes('0x0102030405060708090a0b0c0d0e0f10');

    assert.throws(() => {
      node_forge.aes.startDecrypting(key, iv, null, 12345);
    }, TypeError);
  });

  it('unsupported mode string propagates error from createDecipher', function () {
    const key = hexToBytes('0x00112233445566778899aabbccddeeff');
    const iv = hexToBytes('0x0102030405060708090a0b0c0d0e0f10');

    assert.throws(() => {
      node_forge.aes.startDecrypting(key, iv, null, 'XYZ');
    }, /Unsupported algorithm/);
  });

  it('missing key (null) propagates key‑validation error', function () {
    const key = null;
    const iv = hexToBytes('0x0102030405060708090a0b0c0d0e0f10');

    // The error is thrown during startDecrypting because the key is validated
    // immediately.
    assert.throws(() => {
      node_forge.aes.startDecrypting(key, iv, null, null);
    }, /Invalid key parameter/);
  });

  it('invalid key type (object) propagates key‑validation error', function () {
    const key = { not: 'a valid key' };
    const iv = hexToBytes('0x0102030405060708090a0b0c0d0e0f10');

    assert.throws(() => {
      node_forge.aes.startDecrypting(key, iv, null, null);
    }, /Invalid key parameter/);
  });

  it('null iv causes underlying cipher.start to throw TypeError', function () {
    const key = hexToBytes('0x00112233445566778899aabbccddeeff');
    const iv = null;

    // startDecrypting validates iv when it calls cipher.start internally,
    // so the exception is thrown during the call.
    assert.throws(() => {
      node_forge.aes.startDecrypting(key, iv, null, null);
    }, /Invalid IV parameter/);
  });

  it('iv of wrong type (number) causes underlying cipher.start to throw TypeError', function () {
    const key = hexToBytes('0x00112233445566778899aabbccddeeff');
    const iv = 987654321; // invalid type

    assert.throws(() => {
      node_forge.aes.startDecrypting(key, iv, null, null);
    }, /iv length is not a function/);
  });
});
