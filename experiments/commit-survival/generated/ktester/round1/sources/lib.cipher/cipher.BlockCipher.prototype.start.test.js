const assert = require('assert');
const forge = require('node-forge');

describe('cipher.BlockCipher.prototype.start', function () {
  // shared test data
  let keyBytes, ivBytes, plainBytes, customOut;

  before(function () {
    // 128‑bit key and IV (hex strings converted to binary)
    keyBytes = forge.util.hexToBytes('000102030405060708090a0b0c0d0e0f');
    ivBytes = forge.util.hexToBytes('101112131415161718191a1b1c1d1e1f');
    // a single 16‑byte block of plaintext
    plainBytes = forge.util.hexToBytes('00112233445566778899aabbccddeeff');
  });

  beforeEach(function () {
    // a fresh output buffer for each test
    customOut = forge.util.createBuffer();
  });

  /**
   * Helper that creates a dummy BlockCipher instance. The dummy algorithm
   * implements the minimal interface required by `forge.cipher.BlockCipher`.
   * Its mode.start method will be spied on/overridden in the individual tests.
   *
   * @param {boolean} decrypt - true for decipher, false for cipher.
   * @returns {forge.cipher.BlockCipher}
   */
  function createDummyCipher(decrypt) {
    const dummyAlg = {
      // blockSize is required by the BlockCipher constructor.
      blockSize: 16,
      // mode must provide start, encrypt and decrypt methods.
      mode: {
        // start will be replaced/spied on by the tests.
        start: function () {},
        encrypt: function (input, output) {
          // simple pass‑through encryption – just copy input to output.
          output.putBytes(input.getBytes());
          return true;
        },
        decrypt: function (input, output) {
          // simple pass‑through decryption – just copy input to output.
          output.putBytes(input.getBytes());
          return true;
        }
      },
      // initialize is called by BlockCipher; a no‑op is fine.
      initialize: function () {}
    };

    // key can be an empty buffer; it is not used by our dummy encrypt/decrypt.
    const key = forge.util.createBuffer();

    return new forge.cipher.BlockCipher({
      algorithm: dummyAlg,
      key: key,
      decrypt: decrypt
    });
  }

  it('should clone the options object and not modify the original', function () {
    const cipher = forge.cipher.createCipher('AES-CBC', keyBytes);
    const opts = { iv: ivBytes };
    cipher.start(opts);

    // the original options object must stay unchanged
    assert.strictEqual(opts.iv, ivBytes);
    assert.strictEqual(opts.decrypt, undefined);
    // internal state should be correctly initialised
    assert.strictEqual(cipher._finish, false);
    assert.ok(cipher._input);
    assert.ok(cipher.output);
  });

  it('should use the supplied output buffer', function () {
    const cipher = forge.cipher.createCipher('AES-CBC', keyBytes);
    cipher.start({ iv: ivBytes, output: customOut });

    // the cipher should reference the exact buffer we passed in
    assert.strictEqual(cipher.output, customOut);
  });

  it('should correctly encrypt a single block after start', function () {
    // Use AES‑ECB because the expected ciphertext corresponds to the ECB test vector.
    const cipher = forge.cipher.createCipher('AES-ECB', keyBytes);
    // disable padding so we get exactly one block of ciphertext
    cipher.start({ output: customOut, padding: false });

    // feed the plaintext
    cipher.update(forge.util.createBuffer(plainBytes));
    // finish the encryption
    const ok = cipher.finish();
    assert.ok(ok, 'finish should succeed');

    // obtain the ciphertext as a hex string
    const ciphertextHex = forge.util.bytesToHex(cipher.output.getBytes());

    // expected ciphertext for the given vector (AES‑ECB, key/iv above)
    const expectedHex = '69c4e0d86a7b0430d8cdb78070b4c55a';
    assert.strictEqual(ciphertextHex, expectedHex);
  });

  it('should initialise a decipher with the same parameters', function () {
    // first encrypt to obtain a ciphertext we can later decrypt
    const enc = forge.cipher.createCipher('AES-CBC', keyBytes);
    enc.start({ iv: ivBytes });
    enc.update(forge.util.createBuffer(plainBytes));
    assert.ok(enc.finish());

    const ciphertext = enc.output.getBytes();

    // now create a decipher and start it
    const dec = forge.cipher.createDecipher('AES-CBC', keyBytes);
    dec.start({ iv: ivBytes });
    dec.update(forge.util.createBuffer(ciphertext));
    assert.ok(dec.finish());

    // the output should match the original plaintext
    const recovered = dec.output.getBytes();
    assert.strictEqual(recovered, plainBytes);
  });

  it('should clone options, reset state and call mode.start with only decrypt flag', function () {
    const cipher = createDummyCipher(false);

    // spy on mode.start
    let called = false;
    let receivedOpts = null;
    cipher.mode.start = function (opts) {
      called = true;
      // make a shallow copy to simulate the real implementation
      receivedOpts = Object.assign({}, opts);
    };

    // invoke start with no arguments
    cipher.start();

    // ---- expectations -------------------------------------------------------
    assert.ok(called, 'mode.start should have been called');
    assert.deepStrictEqual(
      receivedOpts,
      { decrypt: false },
      'mode.start should receive only the decrypt flag'
    );
    // a fresh output buffer must be created
    assert.ok(cipher.output, 'cipher.output should be defined');
    // ensure it is a forge buffer (not the same as any external buffer)
    const forgeBufName = forge.util.createBuffer().constructor.name;
    assert.strictEqual(cipher.output.constructor.name, forgeBufName,
      'output should be a forge buffer');
    // internal flags
    assert.strictEqual(cipher._finish, false, '_finish must be reset to false');
    assert.strictEqual(cipher._input.length(), 0, 'input buffer must be empty');
  });

  it('should use the supplied output buffer and forward it to mode.start', function () {
    const cipher = createDummyCipher(false);
    const customOut = forge.util.createBuffer();

    let called = false;
    let receivedOpts = null;
    cipher.mode.start = function (opts) {
      called = true;
      receivedOpts = Object.assign({}, opts);
    };

    cipher.start({ output: customOut });

    assert.ok(called, 'mode.start should have been called');
    assert.strictEqual(cipher.output, customOut, 'cipher.output must be the supplied buffer');
    assert.deepStrictEqual(
      receivedOpts,
      { decrypt: false, output: customOut },
      'mode.start should receive the custom output buffer'
    );
  });

  it('should forward all supplied options (iv, additionalData, tagLength, output)', function () {
    const cipher = createDummyCipher(false);
    const customOut = forge.util.createBuffer();
    const iv = forge.util.hexToBytes('00112233445566778899aabbccddeeff');
    const additionalData = 'abcd';
    const tagLength = 96;

    let called = false;
    let receivedOpts = null;
    cipher.mode.start = function (opts) {
      called = true;
      receivedOpts = Object.assign({}, opts);
    };

    cipher.start({
      iv,
      additionalData,
      tagLength,
      output: customOut
    });

    assert.ok(called, 'mode.start should have been called');
    assert.strictEqual(cipher.output, customOut, 'output buffer must be the custom one');
    assert.deepStrictEqual(
      receivedOpts,
      {
        decrypt: false,
        iv,
        additionalData,
        tagLength,
        output: customOut
      },
      'mode.start should receive a shallow copy of all options'
    );
  });

  it('should reset _finish and clear the input buffer when called after update', function () {
    const cipher = createDummyCipher(false);

    // start first so that internal buffers are created
    cipher.start();

    // Perform an update to ensure internal buffers exist.
    cipher.update(forge.util.createBuffer('some data'));

    // Manually corrupt internal state to verify reset.
    cipher._finish = true;
    cipher._input.putByte(0xAA); // add a byte to the input buffer

    // Spy on mode.start to capture the opts passed.
    let called = false;
    let receivedOpts = null;
    cipher.mode.start = function (opts) {
      called = true;
      receivedOpts = Object.assign({}, opts);
    };

    // Call start again.
    cipher.start({ iv: 'dummy' });

    // ---- expectations -------------------------------------------------------
    assert.ok(called, 'mode.start should have been called');
    assert.strictEqual(cipher._finish, false, '_finish must be reset to false');
    assert.strictEqual(cipher._input.length(), 0, 'input buffer must be cleared');
    // The opts passed should still contain the supplied iv plus decrypt flag.
    assert.deepStrictEqual(
      receivedOpts,
      { decrypt: false, iv: 'dummy' },
      'mode.start should receive the supplied iv and decrypt flag'
    );
  });

  it('should throw TypeError when the algorithm has no mode property', function () {
    // Build a valid algorithm object first.
    const goodAlg = {
      blockSize: 16,
      mode: {
        start: function () {},
        encrypt: function () {},
        decrypt: function () {}
      },
      initialize: function () {}
    };
    const cipher = new forge.cipher.BlockCipher({
      algorithm: goodAlg,
      key: forge.util.createBuffer(),
      decrypt: false
    });

    // Remove the mode property from the cipher instance itself.
    delete cipher.mode;

    assert.throws(
      () => cipher.start(),
      TypeError,
      'Expected TypeError because this.mode.start is not a function'
    );
  });

  it('should throw TypeError when the algorithm\'s mode is null', function () {
    // Build a valid algorithm object first.
    const goodAlg = {
      blockSize: 16,
      mode: {
        start: function () {},
        encrypt: function () {},
        decrypt: function () {}
      },
      initialize: function () {}
    };
    const cipher = new forge.cipher.BlockCipher({
      algorithm: goodAlg,
      key: forge.util.createBuffer(),
      decrypt: false
    });

    // Nullify the mode property on the cipher instance.
    cipher.mode = null;

    assert.throws(
      () => cipher.start(),
      TypeError,
      'Expected TypeError because this.mode.start is not a function'
    );
  });
});
