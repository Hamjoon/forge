let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.BlockCipher.prototype.finish', function(done) {
    // ----- 1. Default padding should succeed -----
    // 128‑bit key and 128‑bit IV for AES‑CBC
    const key = node_forge.random.getBytesSync(16);
    const iv  = node_forge.random.getBytesSync(16);

    // Create a cipher, feed data that is not a multiple of the block size (16 bytes)
    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    cipher.start({iv: iv});
    const plaintext = 'The quick brown fox jumps over the lazy dog'; // 43 bytes
    cipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));

    // finish() without a custom pad should succeed and return true
    const okDefault = cipher.finish();
    assert.strictEqual(okDefault, true, 'Default finish should return true');

    // The output length must be a multiple of the block size (16 bytes)
    const outBytes = cipher.output.getBytes();
    assert.strictEqual(outBytes.length % 16, 0,
      'Cipher output length should be a multiple of block size');

    // ----- 2. Custom pad that returns false should cause finish to fail -----
    const cipherBadPad = node_forge.cipher.createCipher('AES-CBC', key);
    cipherBadPad.start({iv: iv});
    cipherBadPad.update(node_forge.util.createBuffer(plaintext, 'utf8'));

    // Pad function that deliberately returns false (simulating a padding error)
    function badPad(blockSize, input, isUnpad) {
      // Do nothing and indicate failure
      return false;
    }

    const okBadPad = cipherBadPad.finish(badPad);
    assert.strictEqual(okBadPad, false,
      'Finish should return false when custom pad returns false');

    done();
  });
});