let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.gcm.prototype.generateSubHashTable', function(done) {
    // Create a dummy object that provides the `pow` method expected by the
    // implementation.  The real `pow` method multiplies a 128‑bit value by x
    // (i.e. a left‑shift by one bit) in the GCM field and conditionally XORs
    // with the reduction polynomial R = 0xe1000000.  The implementation below
    // follows the same algorithm for 4‑word (32‑bit) blocks.
    const dummy = {
      pow: function(src, dest) {
        // src and dest are arrays of 4 unsigned 32‑bit integers (big‑endian).
        // Preserve the original most‑significant‑bit to decide whether we need
        // to XOR with the reduction constant.
        const msbSet = (src[0] & 0x80000000) !== 0;

        // Perform a 1‑bit left shift across the whole 128‑bit value.
        dest[0] = ((src[0] << 1) | (src[1] >>> 31)) >>> 0;
        dest[1] = ((src[1] << 1) | (src[2] >>> 31)) >>> 0;
        dest[2] = ((src[2] << 1) | (src[3] >>> 31)) >>> 0;
        dest[3] = ((src[3] << 1) | (msbSet ? 1 : 0)) >>> 0;

        // If the original most‑significant‑bit was set, XOR the low word with R.
        if (msbSet) {
          dest[3] ^= 0xe1000000;
        }
      }
    };

    // Bind the prototype method to our dummy object.
    const generateSubHashTable = node_forge.cipher.modes.gcm.prototype.generateSubHashTable;

    // Example inputs.
    const mid = [0x01, 0x02, 0x03, 0x04];
    const bits = 3;               // size = 2^3 = 8, half = 4
    const table = generateSubHashTable.call(dummy, mid, bits);

    // Basic size checks.
    const size = 1 << bits;
    assert.strictEqual(table.length, size, 'Table length should be 2^bits');

    // 1. The zero entry must be all zeros.
    assert.deepStrictEqual(table[0], [0, 0, 0, 0], 'table[0] must be all zeros');

    // 2. The half entry must be a copy of `mid`.
    const half = size >>> 1;
    assert.deepStrictEqual(table[half], mid, 'table[half] must equal the mid value');

    // 3. For indices >= half, the entry must be mid XOR the entry at (i ^ half).
    for (let i = half + 1; i < size; ++i) {
      const c = table[i ^ half];
      const expected = [
        mid[0] ^ c[0],
        mid[1] ^ c[1],
        mid[2] ^ c[2],
        mid[3] ^ c[3]
      ];
      assert.deepStrictEqual(table[i], expected,
        `table[${i}] should be mid XOR table[${i ^ half}]`);
    }

    // 4. For indices < half, the table is built by XOR‑combining earlier entries.
    // Verify a few random combinations.
    for (let i = 1; i < half; ++i) {
      for (let j = 1; j < i; ++j) {
        const sumIdx = i + j;
        const expected = [
          table[i][0] ^ table[j][0],
          table[i][1] ^ table[j][1],
          table[i][2] ^ table[j][2],
          table[i][3] ^ table[j][3]
        ];
        assert.deepStrictEqual(table[sumIdx], expected,
          `table[${sumIdx}] should be XOR of table[${i}] and table[${j}]`);
      }
    }

    done();
  });
});