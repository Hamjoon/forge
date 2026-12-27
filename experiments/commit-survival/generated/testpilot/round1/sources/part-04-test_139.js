let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.cbc.prototype.encrypt', function(done) {
    // Helper to create a simple CBC mode object with a mock block cipher
    function createMockCBC(ivInts) {
      // block size 16 bytes (AES), 4 32‑bit ints
      const blockSize = 16;
      const ints = blockSize / 4;

      // mock block cipher: encrypt just adds 1 to each int
      const mockCipher = {
        encrypt: function(inBlock, outBlock) {
          for (let i = 0; i < ints; ++i) {
            outBlock[i] = inBlock[i] + 1;
          }
        }
      };

      // CBC mode object mimicking node-forge's internal structure
      const cbc = {
        blockSize: blockSize,
        _ints: ints,
        _prev: ivInts.slice(),               // copy of IV
        _inBlock: new Array(ints).fill(0),
        _outBlock: new Array(ints).fill(0),
        cipher: mockCipher,
        // bind the encrypt prototype method from the library
        encrypt: node_forge.cipher.modes.cbc.prototype.encrypt
      };
      return cbc;
    }

    // ---------- Test 1: early‑return when not enough data ----------
    (function() {
      const iv = [0x01010101, 0x02020202, 0x03030303, 0x04040404];
      const cbc = createMockCBC(iv);

      // input buffer smaller than a full block (e.g., 8 bytes)
      const input = node_forge.util.createBuffer();
      input.putInt32(0xdeadbeef); // 4 bytes
      // length is now 4 (< blockSize)
      const output = node_forge.util.createBuffer();

      const ret = cbc.encrypt(input, output, false);
      // Should return true and not write anything to output
      assert.strictEqual(ret, true, 'encrypt should return true for insufficient data');
      assert.strictEqual(output.length(), 0, 'output buffer should remain empty');
    })();

    // ---------- Test 2: proper encryption of a full block ----------
    (function() {
      const iv = [0x01010101, 0x02020202, 0x03030303, 0x04040404];
      const cbc = createMockCBC(iv);

      // Prepare plaintext ints
      const plainInts = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
      const input = node_forge.util.createBuffer();
      plainInts.forEach(v => input.putInt32(v));

      const output = node_forge.util.createBuffer();

      // Perform encryption (finish = true to allow processing)
      const ret = cbc.encrypt(input, output, true);
      // encrypt does not return anything on success (undefined)
      assert.strictEqual(ret, undefined, 'encrypt should not return a value on success');

      // Expected XOR of IV and plaintext
      const expectedXor = plainInts.map((v, i) => v ^ iv[i]);
      // Mock cipher adds 1 to each int
      const expectedOut = expectedXor.map(v => v + 1);

      // Verify output buffer contains the expected ints
      const outInts = [];
      while (output.length() > 0) {
        outInts.push(output.getInt32());
      }
      assert.deepStrictEqual(outInts, expectedOut, 'output buffer should contain encrypted ints');

      // Verify that _prev was updated to the new ciphertext block
      assert.deepStrictEqual(cbc._prev, cbc._outBlock, '_prev should reference the latest outBlock');
      assert.deepStrictEqual(cbc._prev, expectedOut, '_prev should contain the ciphertext values');
    })();

    done();
  });
});