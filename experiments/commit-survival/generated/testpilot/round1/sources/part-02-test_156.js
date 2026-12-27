let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.cipher.modes.ofb.prototype.encrypt', function (done) {
    // Helper to create a forge ByteBuffer from a string.
    // For binary data (key/iv) use 'binary' encoding,
    // for textual data (plaintext) use 'utf8'.
    function buf(str, enc = 'binary') {
      return forge.util.createBuffer(str, enc);
    }

    // Fixed key and IV (16 bytes each for AES) – keep them as raw binary strings.
    const key = buf('\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0a\x0b\x0c\x0d\x0e\x0f').getBytes();
    const iv  = buf('\x10\x11\x12\x13\x14\x15\x16\x17\x18\x19\x1a\x1b\x1c\x1d\x1e\x1f').getBytes();

    // -----------------------------------------------------------------
    // 1. Verify that encrypt returns true and does nothing for empty input
    // -----------------------------------------------------------------
    const emptyCipher = forge.cipher.createCipher('AES-OFB', key);
    emptyCipher.start({ iv: iv });
    const emptyMode = emptyCipher.mode;
    const emptyInput = forge.util.createBuffer(); // zero‑length buffer
    const emptyOutput = forge.util.createBuffer();
    const ret = emptyMode.encrypt(emptyInput, emptyOutput, false);
    assert.strictEqual(ret, true, 'encrypt should return true for empty input');
    assert.strictEqual(emptyOutput.length(), 0, 'output should stay empty for empty input');

    // -----------------------------------------------------------------
    // 2. Compare direct mode.encrypt output with the public API output
    // -----------------------------------------------------------------
    const plaintext = 'The quick brown fox jumps over the lazy dog';
    // Expected ciphertext using the public API (cipher.update / finish)
    const cipherPublic = forge.cipher.createCipher('AES-OFB', key);
    cipherPublic.start({ iv: iv });
    cipherPublic.update(buf(plaintext, 'utf8'));
    cipherPublic.finish();
    const expectedBytes = cipherPublic.output.getBytes();

    // Directly invoke the mode's encrypt method
    const cipherDirect = forge.cipher.createCipher('AES-OFB', key);
    cipherDirect.start({ iv: iv });
    const modeDirect = cipherDirect.mode;
    const inputDirect = buf(plaintext, 'utf8');
    const outputDirect = forge.util.createBuffer();
    // Pass `true` for `finish` to indicate this is the final block
    modeDirect.encrypt(inputDirect, outputDirect, true);
    const actualBytes = outputDirect.getBytes();

    // The two ciphertexts must be identical
    assert.strictEqual(
      actualBytes,
      expectedBytes,
      'Direct mode.encrypt output must match public API output'
    );

    // -----------------------------------------------------------------
    // 3. Verify correct handling of a partial block (non‑multiple of 16 bytes)
    // -----------------------------------------------------------------
    const partialPlain = '1234567890ABCDEF12345'; // 21 bytes → 1 full block + 5 bytes
    const cipherPubPartial = forge.cipher.createCipher('AES-OFB', key);
    cipherPubPartial.start({ iv: iv });
    cipherPubPartial.update(buf(partialPlain, 'utf8'));
    cipherPubPartial.finish();
    const expectedPartial = cipherPubPartial.output.getBytes();

    const cipherDirPartial = forge.cipher.createCipher('AES-OFB', key);
    cipherDirPartial.start({ iv: iv });
    const modeDirPartial = cipherDirPartial.mode;
    const inputPartial = buf(partialPlain, 'utf8');
    const outputPartial = forge.util.createBuffer();
    // First call with finish = false (simulate streaming)
    modeDirPartial.encrypt(inputPartial, outputPartial, false);
    // Second call with empty buffer and finish = true to flush any remaining bytes
    modeDirPartial.encrypt(forge.util.createBuffer(), outputPartial, true);
    const actualPartial = outputPartial.getBytes();

    assert.strictEqual(
      actualPartial,
      expectedPartial,
      'Partial block handling must produce identical ciphertext'
    );

    done();
  });
});