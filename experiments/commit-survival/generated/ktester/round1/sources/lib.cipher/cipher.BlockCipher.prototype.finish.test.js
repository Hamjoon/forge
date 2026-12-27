const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

describe('cipher.BlockCipher.prototype.finish', function () {
  // shared test data
  let key;
  let iv;
  let plaintext;

  before(function () {
    // deterministic key/iv for repeatable results
    key = '\x00'.repeat(16); // 128‑bit zero key
    iv = '\x00'.repeat(16); // 128‑bit zero IV
    plaintext = 'The quick brown fox jumps over the lazy dog';
  });

  // -------------------------------------------------------------------------
  // Helper to create a cipher with a custom afterFinish hook
  // -------------------------------------------------------------------------
  function createCustomCipher(opts) {
    const c = forge.cipher.createCipher('AES-CBC', key);
    // Attach custom afterFinish hook if supplied
    if (opts && typeof opts.afterFinish === 'function') {
      // The mode object is created when start() is called, but we can
      // attach the hook now; it will be used later.
      c.mode.afterFinish = opts.afterFinish;
    }
    return c;
  }

  it('should encrypt and decrypt correctly using default padding', function () {
    // ----- ENCRYPT -----
    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(node_forge.util.createBuffer(plaintext));
    const encOk = cipher.finish(); // default padding
    assert.strictEqual(encOk, true, 'Encryption finish() should succeed');

    const ciphertext = cipher.output.getBytes();
    assert.ok(ciphertext.length > 0, 'Ciphertext should not be empty');

    // ----- DECRYPT -----
    const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
    decipher.start({ iv: iv });
    decipher.update(node_forge.util.createBuffer(ciphertext));
    const decOk = decipher.finish(); // default unpadding
    assert.strictEqual(decOk, true, 'Decryption finish() should succeed');

    const recovered = decipher.output.getBytes();
    assert.strictEqual(recovered, plaintext, 'Decrypted data should match original plaintext');
  });

  it('should return false when a custom pad function signals failure (encryption)', function () {
    // custom pad that always fails
    function badPad(blockSize, input, decrypt) {
      return false;
    }

    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(node_forge.util.createBuffer(plaintext));
    const result = cipher.finish(badPad);
    assert.strictEqual(result, false, 'finish() should return false when pad fails');
  });

  it('should use a custom pad/unpad when provided (CBC mode)', function () {
    // simple PKCS#7‑like pad for demonstration
    function simplePad(blockSize, buffer, decrypt) {
      if (decrypt) {
        // unpad: remove trailing bytes equal to the padding value
        const lastByte = buffer.at(buffer.length() - 1); // now a number
        if (lastByte < 1 || lastByte > blockSize) {
          return false;
        }
        buffer.truncate(lastByte);
        return true;
      } else {
        // pad: add N bytes each of value N
        const overflow = buffer.length() % blockSize;
        const padLen = overflow === 0 ? blockSize : blockSize - overflow;
        const padByte = String.fromCharCode(padLen);
        for (let i = 0; i < padLen; ++i) {
          buffer.putByte(padByte.charCodeAt(0));
        }
        return true;
      }
    }

    // encrypt with custom pad
    const enc = node_forge.cipher.createCipher('AES-CBC', key);
    enc.start({ iv: iv });
    enc.update(node_forge.util.createBuffer(plaintext));
    const encOk = enc.finish(simplePad);
    assert.strictEqual(encOk, true, 'Encryption with custom pad should succeed');

    const ct = enc.output.getBytes();

    // decrypt with same custom pad (used as unpad)
    const dec = node_forge.cipher.createDecipher('AES-CBC', key);
    dec.start({ iv: iv });
    dec.update(node_forge.util.createBuffer(ct));
    const decOk = dec.finish(simplePad);
    assert.strictEqual(decOk, true, 'Decryption with custom unpad should succeed');

    const recovered = dec.output.getBytes();
    assert.strictEqual(recovered, plaintext, 'Recovered plaintext should match original');
  });

  it('should propagate false from an afterFinish hook (CBC mode)', function () {
    const cipher = createCustomCipher({
      afterFinish: function (output, options) {
        return false; // simulate failure after final update
      }
    });
    cipher.start({ iv: iv });
    cipher.update(forge.util.createBuffer('1234567890ABCDEF')); // one block
    const ok = cipher.finish(); // no custom pad
    assert.strictEqual(ok, false);
  });

  it('should propagate an exception thrown by afterFinish hook', function () {
    const cipher = createCustomCipher({
      afterFinish: function () {
        throw new Error('afterFinish error');
      }
    });
    cipher.start({ iv: iv });
    cipher.update(forge.util.createBuffer('1234567890ABCDEF'));
    assert.throws(() => cipher.finish(), /afterFinish error/);
  });

  it('should throw TypeError when finish() is called without start()', function () {
    const cipher = forge.cipher.createCipher('AES-CBC', key);
    // deliberately skip start()
    assert.throws(() => cipher.finish(), TypeError);
  });

  it('should throw TypeError when the algorithm has no mode', function () {
    const badAlg = { initialize: function () { } }; // no .mode and no blockSize
    // BlockCipher constructor expects (algorithm, mode, key, decrypt)
    const cipher = new forge.cipher.BlockCipher(badAlg, null, key, false);
    // start is required to initialise internal buffers
    assert.throws(() => cipher.finish(), TypeError);
  });

  it('should propagate an exception thrown by a custom pad function', function () {
    const cipher = forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(forge.util.createBuffer(plaintext));
    const badPad = function () {
      throw new Error('pad error');
    };
    assert.throws(() => cipher.finish(badPad), /pad error/);
  });

  it('should propagate an exception thrown by a custom unpad function', function () {
    // encrypt first to obtain a ciphertext
    const enc = forge.cipher.createCipher('AES-CBC', key);
    enc.start({ iv: iv });
    enc.update(forge.util.createBuffer(plaintext));
    const encOk = enc.finish();
    assert.strictEqual(encOk, true);
    const ciphertext = enc.output.getBytes();

    // decrypt with a bad unpad
    const dec = forge.cipher.createDecipher('AES-CBC', key);
    dec.start({ iv: iv });
    dec.update(forge.util.createBuffer(ciphertext));
    const badUnpad = function () {
      throw new Error('unpad error');
    };
    assert.throws(() => dec.finish(badUnpad), /unpad error/);
  });
});
