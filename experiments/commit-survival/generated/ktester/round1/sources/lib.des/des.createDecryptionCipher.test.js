const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');

// keep original factories so we can restore them after monkey‑patching
const originalCreateDecipher = forge.cipher.createDecipher;
const originalCreateCipher = forge.cipher.createCipher;

/**
 * Helper that mimics a cipher but records the arguments passed to `start`.
 * It works with both the legacy `start(iv, output)` signature and the newer
 * `{iv, output}` options object.
 */
function dummyCipherRecorder(record) {
  return {
    // called by `forge.des.createDecryptionCipher` (or the test) to start the cipher
    start: function (ivOrOptions, output) {
      record.called = true;
      // support both calling conventions
      if (ivOrOptions && typeof ivOrOptions === 'object' && 'iv' in ivOrOptions) {
        // new API – options object
        record.options = {
          iv: ivOrOptions.iv,
          output: ivOrOptions.output
        };
      } else {
        // legacy API – separate arguments
        record.options = {
          iv: ivOrOptions,
          output: output
        };
      }
    },
    // the other methods are not needed for the current tests but are provided
    // for completeness so that the returned object behaves like a real cipher
    update: function () {},
    finish: function () { return true; },
    output: {
      getBytes: function () { return ''; }
    }
  };
}

describe('des.createDecryptionCipher', function () {
  // Test data that will be reused across the suite
  const key = node_forge.util.createBuffer('12345678'); // 8‑byte DES key
  const iv = node_forge.util.createBuffer('12345678'); // 8‑byte IV for CBC mode
  const plaintext = 'The quick brown fox jumps over the lazy dog';

  afterEach(function () {
    // restore any monkey‑patched factories after each test
    forge.cipher.createDecipher = originalCreateDecipher;
    forge.cipher.createCipher = originalCreateCipher;
  });

  it('should decrypt data that was encrypted with the corresponding encryptor', function () {
    // ---------- Encryption (using the deprecated API) ----------
    const encryptCipher = node_forge.des.startEncrypting(key, iv);
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const encryptFinished = encryptCipher.finish();
    assert.strictEqual(encryptFinished, true, 'encryption should finish successfully');

    // The encrypted bytes are stored in encryptCipher.output (a ByteBuffer)
    const encryptedBytes = encryptCipher.output.getBytes();

    // ---------- Decryption (using the function under test) ----------
    // createDecryptionCipher returns a cipher that still needs to be started
    const decryptCipher = node_forge.des.createDecryptionCipher(key);
    // start the cipher with a **fresh** IV (the previous one was consumed by encryption)
    const ivForDecrypt = node_forge.util.createBuffer('12345678');
    decryptCipher.start(ivForDecrypt);
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const decryptFinished = decryptCipher.finish();
    assert.strictEqual(decryptFinished, true, 'decryption should finish successfully');

    // The decrypted bytes are stored in decryptCipher.output
    const decrypted = decryptCipher.output.getBytes();

    // ---------- Assertion ----------
    assert.strictEqual(decrypted, plaintext, 'decrypted text must match the original plaintext');
  });

  it('createDecryptionCipher - default mode handling (null mode)', function () {
    const call = { called: false, alg: null, key: null };
    forge.cipher.createDecipher = function (alg, key) {
      call.called = true;
      call.alg = alg;
      call.key = key;
      return dummyCipherRecorder({});
    };

    const key = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08');
    const iv = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08');

    const cipher = forge.des.createDecryptionCipher(key, null);
    cipher.start(iv); // triggers the dummy start

    assert.strictEqual(call.called, true, 'forge.cipher.createDecipher should be called');
    assert.strictEqual(call.alg, 'DES-CBC', 'algorithm defaults to DES-CBC');
    assert.strictEqual(call.key, key, 'key is passed through unchanged');
  });

  it('createDecryptionCipher - explicit lower‑case mode', function () {
    const call = { called: false, alg: null };
    forge.cipher.createDecipher = function (alg, key) {
      call.called = true;
      call.alg = alg;
      return dummyCipherRecorder({});
    };

    const key = forge.util.createBuffer('\xAA\xBB\xCC\xDD\xEE\xFF\x00\x11');
    const iv = forge.util.createBuffer('\xAA\xBB\xCC\xDD\xEE\xFF\x00\x11');

    const cipher = forge.des.createDecryptionCipher(key, 'ecb');
    cipher.start(iv);

    assert.strictEqual(call.called, true);
    assert.strictEqual(call.alg, 'DES-ECB');
  });

  it('createDecryptionCipher - mixed‑case mode with 3DES', function () {
    const call = { called: false, alg: null };
    forge.cipher.createDecipher = function (alg, key) {
      call.called = true;
      call.alg = alg;
      return dummyCipherRecorder({});
    };

    const key = forge.util.createBuffer(
      '\x01\x02\x03\x04\x05\x06\x07\x08' +
      '\x09\x0A\x0B\x0C\x0D\x0E\x0F\x10' +
      '\x11\x12\x13\x14\x15\x16\x17\x18'
    );
    const iv = forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00');

    const cipher = forge.des.createDecryptionCipher(key, '3des-ecb');
    cipher.start(iv);

    assert.strictEqual(call.called, true);
    assert.strictEqual(call.alg, 'DES-3DES-ECB');
  });

  it('createDecryptionCipher - undefined mode defaults to CBC', function () {
    const call = { called: false, alg: null };
    forge.cipher.createDecipher = function (alg, key) {
      call.called = true;
      call.alg = alg;
      return dummyCipherRecorder({});
    };

    const key = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08');
    const iv = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08');

    const cipher = forge.des.createDecryptionCipher(key, undefined);
    cipher.start(iv);

    assert.strictEqual(call.called, true);
    assert.strictEqual(call.alg, 'DES-CBC');
  });

  it('createDecryptionCipher - empty string mode results in default CBC algorithm', function () {
    const call = { called: false, alg: null };
    forge.cipher.createDecipher = function (alg, key) {
      call.called = true;
      call.alg = alg;
      return dummyCipherRecorder({});
    };

    const key = forge.util.createBuffer('\xAA\xBB\xCC\xDD\xEE\xFF\x00\x11');
    const iv = forge.util.createBuffer('\x00\x11\x22\x33\x44\x55\x66\x77');

    const cipher = forge.des.createDecryptionCipher(key, '');
    cipher.start(iv);

    assert.strictEqual(call.called, true);
    assert.strictEqual(call.alg, 'DES-CBC');
  });

  it('createDecryptionCipher - non‑string mode throws on creation', function () {
    assert.throws(() => {
      forge.des.createDecryptionCipher(node_forge.util.createBuffer('key'), 123);
    }, TypeError);
  });

  it('createDecryptionCipher - key supplied as ByteBuffer works', function () {
    const key = new forge.util.ByteBuffer('\x01\x02\x03\x04\x05\x06\x07\x08');
    const iv = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08');

    const cipher = forge.des.createDecryptionCipher(key, 'cbc');
    // start should not throw
    assert.doesNotThrow(() => cipher.start(iv));
  });

  it('createDecryptionCipher - 24‑byte key with single‑DES mode (CBC) works', function () {
    const key = forge.util.createBuffer(
      '\x01\x02\x03\x04\x05\x06\x07\x08' +
      '\x09\x0A\x0B\x0C\x0D\x0E\x0F\x10' +
      '\x11\x12\x13\x14\x15\x16\x17\x18'
    );
    const iv = forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00');
    const plaintext = 'Hello, Triple‑DES!';

    // encrypt with the deprecated API (startEncrypting)
    const enc = forge.des.startEncrypting(key, iv);
    enc.update(forge.util.createBuffer(plaintext));
    assert.strictEqual(enc.finish(), true);
    const encrypted = enc.output.getBytes();

    // decrypt with the function under test – use 3DES mode explicitly
    const dec = forge.des.createDecryptionCipher(key, '3des-cbc');
    const iv2 = forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00');
    dec.start(iv2);
    dec.update(forge.util.createBuffer(encrypted));
    assert.strictEqual(dec.finish(), true);
    const decrypted = dec.output.getBytes();

    assert.strictEqual(decrypted, plaintext);
  });

  it('createDecryptionCipher - start method forwards options correctly', function () {
    const record = { called: false, options: null };
    forge.cipher.createDecipher = function (alg, key) {
      return dummyCipherRecorder(record);
    };

    const key = forge.util.createBuffer('\x01\x23\x45\x67\x89\xAB\xCD\xEF');
    const iv = forge.util.createBuffer('\x10\x20\x30\x40\x50\x60\x70\x80');
    const outBuf = forge.util.createBuffer();

    const cipher = forge.des.createDecryptionCipher(key, 'cbc');
    cipher.start(iv, outBuf);

    assert.strictEqual(record.called, true, 'underlying start should be called');
    assert.deepStrictEqual(record.options, { iv: iv, output: outBuf });
  });

  it('createDecryptionCipher - start method with only IV (no output buffer)', function () {
    const record = { called: false, options: null };
    forge.cipher.createDecipher = function (alg, key) {
      return dummyCipherRecorder(record);
    };

    const key = forge.util.createBuffer('\xFE\xDC\xBA\x98\x76\x54\x32\x10');
    const iv = forge.util.createBuffer('\x00\x11\x22\x33\x44\x55\x66\x77');

    const cipher = forge.des.createDecryptionCipher(key, 'ecb');
    cipher.start(iv); // only iv supplied

    assert.strictEqual(record.called, true);
    // node‑forge passes `null` for the missing output buffer
    assert.deepStrictEqual(record.options, { iv: iv, output: null });
  });

  it('createDecryptionCipher - start method with null IV for CBC throws', function () {
    const key = forge.util.createBuffer('\x00\x01\x02\x03\x04\x05\x06\x07');
    const cipher = forge.des.createDecryptionCipher(key, 'cbc');
    assert.throws(() => cipher.start(null), /IV/);
  });

  it('createDecryptionCipher - undefined key throws on creation', function () {
    assert.throws(() => {
      forge.des.createDecryptionCipher(undefined, 'cbc');
    }, TypeError);
  });

  it('createDecryptionCipher - null key throws on creation', function () {
    assert.throws(() => {
      forge.des.createDecryptionCipher(null, 'cbc');
    }, TypeError);
  });

  it('createDecryptionCipher - non‑string/non‑ByteBuffer key throws on creation', function () {
    assert.throws(() => {
      forge.des.createDecryptionCipher(12345, 'cbc');
    }, TypeError);
  });

  it('createDecryptionCipher - short key (<8 bytes) does not throw on start (forge accepts it)', function () {
    const key = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07'); // 7 bytes
    const iv = forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00');
    const cipher = forge.des.createDecryptionCipher(key, 'cbc');
    // forge does not validate key length until actual encryption/decryption,
    // so start should succeed.
    assert.doesNotThrow(() => cipher.start(iv));
  });

  it('createDecryptionCipher - insufficient key length for 3DES (<24 but >8) does not throw on start', function () {
    const key = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0A'); // 10 bytes
    const iv = forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00');
    const cipher = forge.des.createDecryptionCipher(key, 'cbc');
    // same reasoning as the previous test – start succeeds.
    assert.doesNotThrow(() => cipher.start(iv));
  });

  it('createDecryptionCipher - start method with invalid output type does not throw (forge ignores)', function () {
    const key = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08');
    const iv = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08');
    const cipher = forge.des.createDecryptionCipher(key, 'cbc');
    // forge does not type‑check the output buffer at start time.
    assert.doesNotThrow(() => cipher.start(iv, {}));
  });

  it('createDecryptionCipher - start method with invalid iv type throws TypeError', function () {
    const key = forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08');
    const out = forge.util.createBuffer();
    const cipher = forge.des.createDecryptionCipher(key, 'cbc');
    assert.throws(() => cipher.start(123, out), TypeError);
  });

  it('createDecryptionCipher - decrypt flag forces createDecipher', function () {
    let usedCreateCipher = false;
    // temporarily replace createCipher to detect accidental usage
    const originalCreateCipherTmp = forge.cipher.createCipher;
    forge.cipher.createCipher = function () {
      usedCreateCipher = true;
      return originalCreateCipherTmp.apply(this, arguments);
    };

    const key = forge.util.createBuffer('\x00\x11\x22\x33\x44\x55\x66\x77');
    const cipher = forge.des.createDecryptionCipher(key, 'cbc');
    // start with a valid IV to trigger internal initialization
    const iv = forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00');
    assert.doesNotThrow(() => cipher.start(iv));
    assert.strictEqual(usedCreateCipher, false, 'forge.cipher.createCipher must not be called');

    // restore original
    forge.cipher.createCipher = originalCreateCipherTmp;
  });
});
