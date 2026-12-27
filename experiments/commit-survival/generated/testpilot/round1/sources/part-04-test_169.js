let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.gcm.prototype.generateSubHashTable', function(done) {
    // Create a dummy object that provides the `pow` method expected by the implementation.
    const dummy = {
      // For the purpose of this test we simply copy the source block to the destination.
      // This makes the behaviour deterministic while still exercising the XOR‑composition logic.
      pow: function(src, dest) {
        for (let k = 0; k < 4; ++k) {
          dest[k] = src[k];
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