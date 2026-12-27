const assert = require('assert');
const node_forge = require('node-forge');
const forge = node_forge;

/**
 * Helper that creates a BlockCipher (or Decipher) with a selectable mode
 * and allows overriding mode properties such as pad, unpad, afterFinish,
 * blockSize, etc.
 *
 * The helper also ensures that an IV is automatically supplied for modes
 * that require one (e.g., CBC, GCM). This mirrors the behaviour expected
 * by the original tests, which call `cipher.start({})` without explicitly
 * providing an IV.
 *
 * @param {Object} opts
 * @param {string} [opts.modeName='CBC'] - 'CBC', 'GCM', or 'ECB'
 * @param {boolean} [opts.decrypt=false] - true for decipher
 * @param {number} [opts.blockSize] - overrides the cipher's blockSize
 * @param {Function|any} [opts.pad] - custom pad function (may be non‑function for tests)
 * @param {Function|any} [opts.unpad] - custom unpad function (may be non‑function for tests)
 * @param {Function|any} [opts.afterFinish] - custom afterFinish (may be non‑function for tests)
 * @returns {Object} the created cipher/decipher
 */
function createBlockCipher(opts = {}) {
  const modeName = opts.modeName || 'CBC';
  const isDecrypt = !!opts.decrypt;

  // generate a temporary key – the actual value is irrelevant for the
  // finish‑method behaviour tests
  const key = node_forge.random.getBytesSync(16);

  let cipher;
  if (isDecrypt) {
    cipher = node_forge.cipher.createDecipher(`AES-${modeName}`, key);
  } else {
    cipher = node_forge.cipher.createCipher(`AES-${modeName}`, key);
  }

  // allow the test to override blockSize (e.g. set to 8)
  if (Object.prototype.hasOwnProperty.call(opts, 'blockSize')) {
    cipher.blockSize = opts.blockSize;
  }

  // expose the mode object for property overrides
  const mode = cipher.mode;

  if (Object.prototype.hasOwnProperty.call(opts, 'pad')) {
    mode.pad = opts.pad;
  }
  if (Object.prototype.hasOwnProperty.call(opts, 'unpad')) {
    mode.unpad = opts.unpad;
  }
  if (Object.prototype.hasOwnProperty.call(opts, 'afterFinish')) {
    mode.afterFinish = opts.afterFinish;
  }

  // -----------------------------------------------------------------
  // Ensure an IV is present for modes that require it.
  // The tests frequently call `cipher.start({})` without an IV,
  // which causes node‑forge to throw "Invalid IV parameter".
  // We generate a random IV once and transparently inject it when
  // start() is invoked without an explicit iv option.
  // -----------------------------------------------------------------
  const defaultIv = node_forge.random.getBytesSync(16);
  const originalStart = cipher.start.bind(cipher);
  cipher.start = function (options) {
    options = options || {};
    // Most modes (CBC, GCM, etc.) expect an IV; ECB does not.
    // Supplying an IV to ECB is harmless, so we add it unconditionally
    // when it is missing.
    if (!options.iv) {
      options.iv = defaultIv;
    }
    return originalStart(options);
  };

  return cipher;
}

describe('cipher.BlockCipher.prototype.finish', function () {
  let key;
  let iv;

  // generate a fresh key/iv for each test
  beforeEach(function () {
    // 128‑bit key for AES
    key = node_forge.random.getBytesSync(16);
    // 128‑bit IV (16 bytes) for CBC/GCM
    iv = node_forge.random.getBytesSync(16);
  });

  afterEach(function () {
    // nothing to clean up for node‑forge
  });

  it('should apply default PKCS#7 padding in CBC mode and decrypt correctly', function () {
    // ---------- encrypt ----------
    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    // "hello" is 5 bytes → needs padding to 16‑byte block
    cipher.update(node_forge.util.createBuffer('hello'));
    const encOk = cipher.finish(); // default padding
    assert.strictEqual(encOk, true, 'finish() should succeed');
    // output length must be a multiple of the block size (16)
    assert.strictEqual(
      cipher.output.length() % cipher.blockSize,
      0,
      'cipher output must be block‑aligned'
    );

    // ---------- decrypt ----------
    const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
    decipher.start({ iv: iv });
    decipher.update(cipher.output);
    const decOk = decipher.finish(); // default unpadding
    assert.strictEqual(decOk, true, 'decrypt finish() should succeed');
    assert.strictEqual(
      decipher.output.toString(),
      'hello',
      'decrypted plaintext must match original'
    );
  });

  it('should invoke a custom padding function when supplied', function () {
    let padCalled = false;

    // custom PKCS#7‑style pad implementation
    function customPad(blockSize, input, decrypt) {
      padCalled = true;
      // only pad on encryption (decrypt === false)
      if (!decrypt) {
        const padLen = blockSize - (input.length() % blockSize);
        const padByte = String.fromCharCode(padLen);
        for (let i = 0; i < padLen; ++i) {
          input.putByte(padByte.charCodeAt(0));
        }
      }
      return true;
    }

    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    // "test" is 4 bytes → needs 12‑byte padding
    cipher.update(node_forge.util.createBuffer('test'));
    const ok = cipher.finish(customPad);
    assert.strictEqual(ok, true, 'finish() with custom pad should succeed');
    assert.strictEqual(padCalled, true, 'custom pad function must be called');
    // output must still be block‑aligned
    assert.strictEqual(
      cipher.output.length() % cipher.blockSize,
      0,
      'output length must be a multiple of block size after custom pad'
    );
  });

  it('should correctly handle GCM mode where afterFinish appends the auth tag', function () {
    const gcmCipher = node_forge.cipher.createCipher('AES-GCM', key);
    gcmCipher.start({ iv: iv, tagLength: 128 });
    const plain = 'node-forge-gcm-test';
    gcmCipher.update(node_forge.util.createBuffer(plain));
    const ok = gcmCipher.finish(); // afterFinish adds the tag internally
    assert.strictEqual(ok, true, 'GCM finish() should succeed');

    // In node‑forge the authentication tag is stored in mode.tag,
    // while the ciphertext length equals the plaintext length.
    const tag = gcmCipher.mode.tag.getBytes(); // 16‑byte tag
    const cipherText = gcmCipher.output.getBytes(); // ciphertext only

    assert.strictEqual(tag.length, 16, 'auth tag should be 16 bytes');
    assert.strictEqual(
      cipherText.length,
      plain.length,
      'ciphertext length should equal plaintext length'
    );

    // Decrypt to ensure the tag is validated.
    const gcmDec = node_forge.cipher.createDecipher('AES-GCM', key);
    gcmDec.start({ iv: iv, tagLength: 128, tag: tag });
    gcmDec.update(node_forge.util.createBuffer(cipherText));
    const decOk = gcmDec.finish();
    assert.strictEqual(decOk, true, 'GCM decryption finish() should succeed');
    assert.strictEqual(gcmDec.output.toString(), plain, 'GCM decrypted text must match original');
  });

  it('encrypt with CBC and custom padding (pad succeeds)', function () {
    const cipher = createBlockCipher({ modeName: 'CBC' });
    cipher.start({});
    cipher.update(forge.util.createBuffer('ABCD')); // 4 bytes, blockSize 8 → overflow 4
    const ok = cipher.finish(function (blockSize, buffer, decrypt) {
      // simple pad that always succeeds
      return true;
    });
    assert.strictEqual(ok, true, 'finish should succeed with custom pad');
  });

  it('encrypt with GCM mode ignores custom padding', function () {
    const cipher = createBlockCipher({ modeName: 'GCM' });
    cipher.start({});
    cipher.update(forge.util.createBuffer('test'));
    const ok = cipher.finish(function () {
      // should never be called
      throw new Error('custom pad invoked unexpectedly');
    });
    assert.strictEqual(ok, true, 'finish should succeed and ignore custom pad');
  });

  it('encrypt with CBC where default pad returns false', function () {
    const cipher = createBlockCipher({
      modeName: 'CBC',
      pad: function () { return false; } // default pad fails
    });
    cipher.start({});
    cipher.update(forge.util.createBuffer('data'));
    const ok = cipher.finish(); // no custom pad
    assert.strictEqual(ok, false, 'finish should abort when default pad returns false');
  });

  it('decrypt with CBC where unpad succeeds', function () {
    const decipher = createBlockCipher({
      modeName: 'CBC',
      decrypt: true,
      unpad: function () { return true; }
    });
    decipher.start({});
    decipher.update(forge.util.createBuffer('payload'));
    const ok = decipher.finish();
    assert.strictEqual(ok, true, 'finish should succeed when unpad returns true');
  });

  it('decrypt with CBC where unpad returns false', function () {
    const decipher = createBlockCipher({
      modeName: 'CBC',
      decrypt: true,
      unpad: function () { return false; }
    });
    decipher.start({});
    decipher.update(forge.util.createBuffer('payload'));
    const ok = decipher.finish();
    assert.strictEqual(ok, false, 'finish should abort when unpad returns false');
  });

  it('mode.afterFinish returning true leads to success', function () {
    const cipher = createBlockCipher({
      modeName: 'CBC',
      afterFinish: function () { return true; }
    });
    cipher.start({});
    cipher.update(forge.util.createBuffer('msg'));
    const ok = cipher.finish();
    assert.strictEqual(ok, true, 'finish should succeed when afterFinish returns true');
  });

  it('mode.afterFinish returning false causes finish to fail', function () {
    const cipher = createBlockCipher({
      modeName: 'CBC',
      afterFinish: function () { return false; }
    });
    cipher.start({});
    cipher.update(forge.util.createBuffer('msg'));
    const ok = cipher.finish();
    assert.strictEqual(ok, false, 'finish should fail when afterFinish returns false');
  });

  it('encrypt with CBC using default pad that succeeds', function () {
    const cipher = createBlockCipher({
      modeName: 'CBC',
      pad: function () { return true; } // default pad works
    });
    cipher.start({});
    cipher.update(forge.util.createBuffer('hello'));
    const ok = cipher.finish();
    assert.strictEqual(ok, true, 'finish should succeed with working default pad');
  });

  it('encrypt with ECB and custom padding (pad succeeds)', function () {
    const cipher = createBlockCipher({ modeName: 'ECB' });
    cipher.start({});
    cipher.update(forge.util.createBuffer('AB'));
    const ok = cipher.finish(function (blockSize, buffer, decrypt) {
      return true; // custom pad succeeds
    });
    assert.strictEqual(ok, true, 'finish should succeed with custom pad in ECB mode');
  });

  it('encrypt with CBC where mode.pad is undefined', function () {
    const cipher = createBlockCipher({
      modeName: 'CBC',
      // deliberately omit pad
    });
    // delete pad if it exists
    delete cipher.mode.pad;
    cipher.start({});
    cipher.update(forge.util.createBuffer('data'));
    const ok = cipher.finish();
    assert.strictEqual(ok, true, 'finish should succeed when pad is undefined');
  });

  it('decrypt with CBC where mode.unpad is undefined', function () {
    const decipher = createBlockCipher({
      modeName: 'CBC',
      decrypt: true
      // no unpad defined
    });
    delete decipher.mode.unpad;
    decipher.start({});
    decipher.update(forge.util.createBuffer('data'));
    const ok = decipher.finish();
    assert.strictEqual(ok, true, 'finish should succeed when unpad is undefined');
  });

  it('custom pad overrides default pad that would fail', function () {
    const cipher = createBlockCipher({
      modeName: 'CBC',
      pad: function () { return false; } // default pad fails
    });
    cipher.start({});
    cipher.update(forge.util.createBuffer('12345'));
    const ok = cipher.finish(function (blockSize, buffer, decrypt) {
      // custom pad always succeeds
      return true;
    });
    assert.strictEqual(ok, true, 'finish should succeed because custom pad overrides default');
  });

  it('custom pad returns false causing finish to fail', function () {
    const cipher = createBlockCipher({ modeName: 'CBC' });
    cipher.start({});
    cipher.update(forge.util.createBuffer('12345'));
    const ok = cipher.finish(function () { return false; });
    assert.strictEqual(ok, false, 'finish should fail when custom pad returns false');
  });

  it('custom pad receives correct overflow information', function () {
    const cipher = createBlockCipher({ modeName: 'CBC', blockSize: 8 });
    cipher.start({});
    // feed exactly 5 bytes (overflow = 5)
    cipher.update(forge.util.createBuffer('ABCDE'));
    const ok = cipher.finish(function (blockSize, buffer, decrypt) {
      // verify that blockSize and buffer length match expectations
      assert.strictEqual(blockSize, 8, 'blockSize should be 8');
      assert.strictEqual(buffer.length(), 5, 'buffer should contain the 5 overflow bytes');
      return true;
    });
    assert.strictEqual(ok, true, 'finish should succeed when custom pad validates overflow');
  });

  it('afterFinish returning false after successful padding causes failure', function () {
    const cipher = createBlockCipher({
      modeName: 'CBC',
      pad: function () { return true; },
      afterFinish: function () { return false; }
    });
    cipher.start({});
    cipher.update(forge.util.createBuffer('msg'));
    const ok = cipher.finish();
    assert.strictEqual(ok, false, 'finish should fail because afterFinish returned false');
  });

  it('calling finish without start should throw TypeError', function () {
    const cipher = createBlockCipher({ modeName: 'CBC' });
    // Do NOT call start()
    assert.throws(() => {
      cipher.finish();
    }, TypeError, 'expected TypeError due to missing _input buffer');
  });

  it('non‑function pad argument should cause TypeError', function () {
    const cipher = createBlockCipher({ modeName: 'CBC' });
    cipher.start({});
    cipher.update(forge.util.createBuffer('data'));
    assert.throws(() => {
      // 42 is not a function
      cipher.finish(42);
    }, TypeError, 'expected TypeError because pad is not callable');
  });

  it('mode.pad being a non‑function should cause TypeError', function () {
    const cipher = createBlockCipher({
      modeName: 'CBC',
      pad: 'notAFunction' // deliberately wrong type
    });
    // Ensure the property is a string, not a function
    cipher.start({});
    cipher.update(forge.util.createBuffer('data'));
    assert.throws(() => {
      cipher.finish();
    }, TypeError, 'expected TypeError when mode.pad is not a function');
  });

  it('mode.unpad being a non‑function should cause TypeError', function () {
    const decipher = createBlockCipher({
      modeName: 'CBC',
      decrypt: true,
      unpad: {} // wrong type
    });
    decipher.start({});
    decipher.update(forge.util.createBuffer('data'));
    assert.throws(() => {
      decipher.finish();
    }, TypeError, 'expected TypeError when mode.unpad is not a function');
  });

  it('mode.afterFinish being a non‑function should cause TypeError', function () {
    const cipher = createBlockCipher({
      modeName: 'CBC',
      afterFinish: true // wrong type
    });
    cipher.start({});
    cipher.update(forge.util.createBuffer('data'));
    assert.throws(() => {
      cipher.finish();
    }, TypeError, 'expected TypeError when mode.afterFinish is not a function');
  });

  it('algorithm without a mode object should cause TypeError', function () {
    // Create a dummy algorithm lacking a mode property.
    const algorithm = {}; // no mode
    const key = 'k';
    const cipher = new forge.cipher.BlockCipher({
      algorithm: algorithm,
      key: key,
      decrypt: false
    });
    // start to initialise buffers (mode.start will fail later)
    assert.throws(() => {
      cipher.start({});
    }, TypeError, 'expected TypeError because mode is undefined');
  });

  it('undefined blockSize should cause TypeError during custom pad', function () {
    const cipher = createBlockCipher({
      modeName: 'CBC',
      blockSize: undefined // deliberately omit blockSize
    });
    cipher.start({});
    cipher.update(forge.util.createBuffer('12345'));
    // custom pad that expects a numeric blockSize and throws otherwise
    const customPad = function (blockSize, buffer, decrypt) {
      if (typeof blockSize !== 'number') {
        throw new TypeError('blockSize must be a number');
      }
      return true;
    };
    assert.throws(() => {
      cipher.finish(customPad);
    }, TypeError, 'expected TypeError because blockSize is undefined');
  });
});
