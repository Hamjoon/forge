let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.gcm.prototype.encrypt', function(done) {
    const forge = node_forge;
    const blockSize = 16; // AES block size

    // Helper to create a fresh GCM cipher
    function newGcmCipher() {
      const keyBytes = forge.util.createBuffer('0123456789abcdef').getBytes(); // 16‑byte key (AES‑128)
      const ivBytes  = forge.util.createBuffer('123456789012').getBytes();   // 12‑byte IV (typical for GCM)
      const cipher = forge.cipher.createCipher('AES-GCM', keyBytes);
      cipher.start({iv: ivBytes});
      return cipher.mode;
    }

    // ---------- 1. Zero‑length input ----------
    (function() {
      const mode = newGcmCipher();
      const input  = forge.util.createBuffer('');
      const output = forge.util.createBuffer();
      const ret = mode.encrypt(input, output, false);
      assert.strictEqual(ret, true, 'Zero‑length encrypt should return true');
      assert.strictEqual(output.length(), 0, 'Output should be empty for zero‑length input');
    })();

    // ---------- 2. Full‑block input (16 bytes) ----------
    (function() {
      const mode = newGcmCipher();
      const plaintext = forge.util.createBuffer('A'.repeat(blockSize));
      // encrypt consumes the input buffer, so create a fresh one from the same bytes
      const input = forge.util.createBuffer(plaintext.bytes());
      const output = forge.util.createBuffer();
      const ret = mode.encrypt(input, output, false);
      assert.strictEqual(ret, undefined, 'Full‑block encrypt should not return early');
      assert.strictEqual(output.length(), blockSize, 'Output length must equal block size');
      // ciphertext must differ from plaintext (GCM XORs with keystream)
      const cipherBytes = output.getBytes();
      const plainBytes = plaintext.getBytes();
      assert.notStrictEqual(cipherBytes, plainBytes, 'Ciphertext should differ from plaintext');
    })();

    // ---------- 3. Partial block without finish ----------
    (function() {
      const mode = newGcmCipher();
      const inputData = 'Hello'; // 5 bytes < blockSize
      // create a fresh buffer for the encrypt call
      const input = forge.util.createBuffer(inputData);
      const output = forge.util.createBuffer();
      const ret = mode.encrypt(input, output, false);
      assert.strictEqual(ret, true, 'Partial block encrypt without finish should return true');
      assert.strictEqual(output.length(), inputData.length, 'Output length must match input length');
    })();

    // ---------- 4. Partial block with finish ----------
    (function() {
      const mode = newGcmCipher();
      const inputData = 'World'; // 5 bytes < blockSize
      // create a fresh buffer for the encrypt call
      const input = forge.util.createBuffer(inputData);
      const output = forge.util.createBuffer();
      const ret = mode.encrypt(input, output, true);
      assert.strictEqual(ret, undefined, 'Partial block encrypt with finish should not return early');
      assert.strictEqual(output.length(), inputData.length, 'Output length must match input length');
    })();

    done();
  });
});