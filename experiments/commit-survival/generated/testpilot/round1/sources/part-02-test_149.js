let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.cfb.prototype.encrypt', function(done) {
    const forge = node_forge;

    // Hex strings for key and IV (16‑byte AES)
    const keyHex = '00112233445566778899aabbccddeeff';
    const ivHex  = '0102030405060708090a0b0c0d0e0f10';

    // ---------- Test 1: empty input ----------
    (function() {
      // fresh key/iv buffers for this cipher instance
      const key = forge.util.createBuffer(keyHex, 'hex');
      const iv  = forge.util.createBuffer(ivHex,  'hex');

      const cipher = forge.cipher.createCipher('AES-CFB', key);
      cipher.start({iv: iv});
      const mode = cipher.mode;

      const input  = forge.util.createBuffer('', 'raw');
      const output = forge.util.createBuffer();

      const ret = mode.encrypt(input, output, false);
      assert.strictEqual(ret, true, 'Empty input should return true');
      assert.strictEqual(output.length(), 0, 'Output should be empty for empty input');
    })();

    // ---------- Test 2: full block (16 bytes) ----------
    (function() {
      const key = forge.util.createBuffer(keyHex, 'hex');
      const iv  = forge.util.createBuffer(ivHex,  'hex');

      const plaintext = forge.util.createBuffer('0123456789abcdef', 'raw');

      // Expected ciphertext using the high‑level API
      const expectedCipher = forge.cipher.createCipher('AES-CFB', key.clone());
      expectedCipher.start({iv: iv.clone()});
      expectedCipher.update(plaintext.clone());
      expectedCipher.finish();
      const expected = expectedCipher.output.clone();

      // Cipher using the low‑level mode.encrypt
      const cipher = forge.cipher.createCipher('AES-CFB', key.clone());
      cipher.start({iv: iv.clone()});
      const mode = cipher.mode;

      const input  = plaintext.clone(); // fresh buffer for the low‑level call
      const output = forge.util.createBuffer();

      mode.encrypt(input, output, true); // finish = true for a single block

      assert.strictEqual(output.toHex(), expected.toHex(),
        'Full‑block encryption output should match high‑level API');
    })();

    // ---------- Test 3: partial block (10 bytes) ----------
    (function() {
      const key = forge.util.createBuffer(keyHex, 'hex');
      const iv  = forge.util.createBuffer(ivHex,  'hex');

      const plaintext = forge.util.createBuffer('1234567890', 'raw'); // 10 bytes < 16

      // Expected ciphertext using the high‑level API
      const expectedCipher = forge.cipher.createCipher('AES-CFB', key.clone());
      expectedCipher.start({iv: iv.clone()});
      expectedCipher.update(plaintext.clone());
      expectedCipher.finish();
      const expected = expectedCipher.output.clone();

      // Cipher using the low‑level mode.encrypt in two steps (partial + finish)
      const cipher = forge.cipher.createCipher('AES-CFB', key.clone());
      cipher.start({iv: iv.clone()});
      const mode = cipher.mode;

      const inputPart  = plaintext.clone();
      const outputPart = forge.util.createBuffer();

      // First call: not finished, should produce partial output and return true
      const ret = mode.encrypt(inputPart, outputPart, false);
      assert.strictEqual(ret, true, 'Partial block encrypt should return true when not finished');

      // Second call: finish the stream with an empty buffer
      const emptyInput = forge.util.createBuffer('', 'raw');
      mode.encrypt(emptyInput, outputPart, true);

      assert.strictEqual(outputPart.toHex(), expected.toHex(),
        'Partial‑block encryption output should match high‑level API after finish');
    })();

    done();
  });
});