// ---------------------------------------------------------------
// Fixed test for node‑forge BlockCipher (simple 1‑byte XOR cipher)
// ---------------------------------------------------------------
let assert = require('assert');
let forge = require('node-forge');   // use the main forge export

describe('test node_forge', function () {
  it('test node-forge.cipher.BlockCipher', function (done) {
    // -----------------------------------------------------------------
    // Simple XOR block cipher (1‑byte block) – encrypt & decrypt callbacks
    // -----------------------------------------------------------------
    const xorKey = 0xAA;
    const BlockCipher = forge.cipher.BlockCipher; // correct reference

    // Helper to create a fresh BlockCipher instance
    function createXorCipher() {
      return new BlockCipher({
        blockSize: 1, // 1‑byte blocks
        encrypt: function (input, output) {
          // input & output are forge.util.ByteBuffer objects
          const b = input.getByte();
          output.putByte(b ^ xorKey);
        },
        decrypt: function (input, output) {
          const b = input.getByte();
          output.putByte(b ^ xorKey);
        }
      });
    }

    // -------------------------------------------------
    // Encryption
    // -------------------------------------------------
    const cipher = createXorCipher();

    // start() expects an options object; we give it a dummy mode
    // (the mode property is not used by our callbacks but avoids the
    // internal “undefined mode” error).
    cipher.start({ encrypt: true, mode: 'none' });

    // Plaintext buffer containing the character 'A' (0x41)
    const plaintext = forge.util.createBuffer('A');

    cipher.update(plaintext);
    cipher.finish();

    // Expected ciphertext: 0x41 ^ 0xAA = 0xEB
    const expectedCipherByte = String.fromCharCode(0x41 ^ xorKey);
    const ciphertext = cipher.output.getBytes();

    assert.strictEqual(
      ciphertext,
      expectedCipherByte,
      'Ciphertext does not match expected XOR result'
    );

    // -------------------------------------------------
    // Decryption
    // -------------------------------------------------
    const decipher = createXorCipher();

    // Again provide a dummy mode to keep the internal code happy
    decipher.start({ encrypt: false, mode: 'none' });

    // Feed the ciphertext back in as a ByteBuffer
    decipher.update(forge.util.createBuffer(ciphertext));
    decipher.finish();

    const decrypted = decipher.output.getBytes();

    assert.strictEqual(
      decrypted,
      'A',
      'Decrypted text should equal original plaintext'
    );

    done();
  });
});