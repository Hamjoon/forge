let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.ctr.prototype.encrypt', function(done) {
    // Prepare key, iv and plaintext (non‑multiple of block size to test partial handling)
    const key = node_forge.random.getBytesSync(16); // AES‑128
    const iv = node_forge.random.getBytesSync(16); // 16‑byte counter block
    const plainTextStr = 'The quick brown fox'; // 19 bytes → partial block
    const plainBuffer = node_forge.util.createBuffer(plainTextStr);

    // ---------- Expected ciphertext using the high‑level API ----------
    const cipherHigh = node_forge.cipher.createCipher('AES-CTR', key);
    cipherHigh.start({ iv: iv });
    // clone because update consumes the buffer – use a fresh buffer created from the same bytes
    cipherHigh.update(node_forge.util.createBuffer(plainBuffer.bytes()));
    cipherHigh.finish();
    const expectedCipher = cipherHigh.output.getBytes();

    // ---------- Cipher that will be exercised via the low‑level mode ----------
    const cipherLow = node_forge.cipher.createCipher('AES-CTR', key);
    cipherLow.start({ iv: iv });
    const mode = cipherLow.mode; // CTR mode instance

    // Prepare fresh input and an empty output buffer
    const input = node_forge.util.createBuffer(plainBuffer.bytes()); // fresh copy
    const output = node_forge.util.createBuffer();

    // Call the low‑level encrypt implementation (finish = true)
    const ret = mode.encrypt(input, output, true);

    // Verify that the method reports success
    assert.strictEqual(ret, true, 'encrypt should return true');

    // Verify that the ciphertext matches the high‑level result
    const actualCipher = output.getBytes();
    assert.strictEqual(actualCipher, expectedCipher,
      'CTR encrypt output should match high‑level API output');

    // ---------- Edge case: zero‑length input ----------
    const emptyInput = node_forge.util.createBuffer('');
    const emptyOutput = node_forge.util.createBuffer();
    const retEmpty = mode.encrypt(emptyInput, emptyOutput, true);
    assert.strictEqual(retEmpty, true, 'encrypt should return true for empty input');
    assert.strictEqual(emptyOutput.length(), 0, 'output should remain empty for empty input');

    done();
  });
});