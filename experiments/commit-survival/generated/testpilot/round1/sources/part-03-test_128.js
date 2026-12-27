let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.ecb.prototype.decrypt', function(done) {
    // ----- Helper: dummy block cipher -----
    const dummyCipher = {
      blockSize: 16, // AES block size in bytes
      // Decrypt simply bitwise-NOTs each 32‑bit word
      decrypt: function(inBlock, outBlock) {
        for (let i = 0; i < inBlock.length; ++i) {
          outBlock[i] = ~inBlock[i];
        }
      }
    };

    // ----- Create ECB mode instance -----
    const ecbMode = new node_forge.cipher.modes.ecb(dummyCipher);

    // ----- Test 1: insufficient input (should return true, no output) -----
    const shortInput = node_forge.util.createBuffer();
    // 8 bytes (< blockSize)
    shortInput.putInt32(0x11223344);
    shortInput.putInt32(0x55667788);
    const shortOutput = node_forge.util.createBuffer();

    const ret = ecbMode.decrypt(shortInput, shortOutput, false);
    // The function returns true for the early‑exit case
    assert.strictEqual(ret, true, 'Expected early‑return true for short input');
    // No data should have been written to the output buffer
    assert.strictEqual(shortOutput.length(), 0, 'Output buffer should remain empty');

    // ----- Test 2: exact one block input (should decrypt correctly) -----
    const input = node_forge.util.createBuffer();
    // Fill with four 32‑bit words (16 bytes total)
    const plainWords = [0x01020304, 0x05060708, 0x090A0B0C, 0x0D0E0F10];
    plainWords.forEach(w => input.putInt32(w));

    const output = node_forge.util.createBuffer();

    // Perform decryption (no early return expected)
    const ret2 = ecbMode.decrypt(input, output, false);
    // No explicit return value for the normal path
    assert.strictEqual(ret2, undefined, 'Decrypt should not return a value on success');

    // Verify that the output contains the bitwise‑NOT of each input word
    const expectedWords = plainWords.map(w => ~w >>> 0); // >>>0 to force unsigned 32‑bit
    const actualWords = [];
    for (let i = 0; i < expectedWords.length; ++i) {
      actualWords.push(output.getInt32());
    }

    assert.deepStrictEqual(actualWords, expectedWords,
      'Decrypted output does not match expected transformed data');

    done();
  });
});