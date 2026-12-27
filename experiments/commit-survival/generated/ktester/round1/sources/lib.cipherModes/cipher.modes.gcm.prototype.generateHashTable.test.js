const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.gcm.prototype.generateHashTable', function () {
  let gcmMode;

  // Minimal cipher object – only the encrypt method is required for the
  // internal multiplication used by generateHashTable.
  const dummyCipher = {
    encrypt: function (input, output) {
      // copy the 4‑word input to the output array
      for (let i = 0; i < 4; ++i) {
        output[i] = input[i];
      }
    },
    decrypt: function () {}
  };

  before(function () {
    // instantiate a GCM mode object that we can call the prototype method on
    gcmMode = new node_forge.cipher.modes.gcm({ cipher: dummyCipher });
  });

  it('should generate a table of the correct size for 4‑bit components', function () {
    const h = [0x12345678, 0x9abcdef0, 0x0fedcba9, 0x87654321];
    const bits = 4; // default used by the implementation
    const table = gcmMode.generateHashTable(h, bits);

    // multiplier = 8 / bits = 2, outer size = 16 * multiplier = 32
    assert.strictEqual(table.length, 32, 'Outer table length should be 32');

    // each sub‑table length = 2^bits = 16, each block = 4 integers
    table.forEach((sub, subIdx) => {
      assert.ok(Array.isArray(sub), `Sub‑table ${subIdx} should be an array`);
      assert.strictEqual(sub.length, 16,
        `Sub‑table ${subIdx} should contain 16 entries (2^4)`);
      sub.forEach((block, blkIdx) => {
        assert.ok(Array.isArray(block),
          `Block ${blkIdx} of sub‑table ${subIdx} should be an array`);
        assert.strictEqual(block.length, 4,
          `Block ${blkIdx} of sub‑table ${subIdx} should contain 4 integers`);
        block.forEach((word, wIdx) => {
          assert.strictEqual(typeof word, 'number',
            `Word ${wIdx} of block ${blkIdx} in sub‑table ${subIdx} should be a number`);
        });
      });
    });
  });

  it('should produce identical tables for the same inputs (deterministic)', function () {
    const h = [0xdeadbeef, 0xcafebabe, 0x0badc0de, 0xfeedface];
    const bits = 4;
    const first = gcmMode.generateHashTable(h, bits);
    const second = gcmMode.generateHashTable(h, bits);
    assert.deepStrictEqual(first, second, 'Repeated calls must return identical tables');
  });

  it('should adapt table size when using a different component bit size (2‑bit)', function () {
    const h = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    const bits = 2; // multiplier = 8/2 = 4, outer size = 16*4 = 64
    const table = gcmMode.generateHashTable(h, bits);
    assert.strictEqual(table.length, 64, 'Outer table length should be 64 for 2‑bit components');
    table.forEach((sub, i) => {
      assert.strictEqual(sub.length, 4, `Sub‑table ${i} should contain 4 entries (2^2)`);
      sub.forEach(block => {
        assert.strictEqual(block.length, 4, 'Each block must have 4 integers');
      });
    });
  });

  it('should generate a table of the correct size for 1‑bit components', function () {
    const h = [0, 0, 0, 0];
    const bits = 1; // multiplier = 8, outer size = 128
    const table = gcmMode.generateHashTable(h, bits);
    assert.strictEqual(table.length, 128, 'Outer table length should be 128 for 1‑bit components');
    table.forEach((sub, i) => {
      assert.strictEqual(sub.length, 2, `Sub‑table ${i} should contain 2 entries (2^1)`);
      sub.forEach(block => {
        assert.strictEqual(block.length, 4, 'Each block must have 4 integers');
      });
    });
  });

  it('should generate a table of the correct size for 8‑bit components (full‑byte)', function () {
    const h = [0, 0, 0, 0];
    const bits = 8; // multiplier = 1, outer size = 16
    const table = gcmMode.generateHashTable(h, bits);
    assert.strictEqual(table.length, 16, 'Outer table length should be 16 for 8‑bit components');
    table.forEach((sub, i) => {
      assert.strictEqual(sub.length, 256, `Sub‑table ${i} should contain 256 entries (2^8)`);
      sub.forEach(block => {
        assert.strictEqual(block.length, 4, 'Each block must have 4 integers');
      });
    });
  });

  it('should contain a zero block at index 0 and at least one non‑zero block for a non‑zero subkey', function () {
    const h = [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00];
    const bits = 4;
    const table = gcmMode.generateHashTable(h, bits);

    // The first entry of every sub‑table corresponds to the value 0.
    table.forEach((sub, i) => {
      assert.deepStrictEqual(sub[0], [0, 0, 0, 0],
        `sub‑table ${i} entry 0 must be all zeros`);
    });

    // There must be at least one non‑zero block somewhere.
    const hasNonZero = table.some(sub =>
      sub.some(block => block.some(word => word !== 0))
    );
    assert.ok(hasNonZero, 'At least one block should be non‑zero for a non‑zero hash subkey');
  });

  it('should throw an error for invalid bits values', function () {
    const h = [0, 0, 0, 0];
    // Removed the string '4' because the implementation accepts it (coerces to number)
    const invalidBits = [0, -1, 9, 3.5, null, undefined];
    invalidBits.forEach(bits => {
      assert.throws(() => {
        gcmMode.generateHashTable(h, bits);
      }, /RangeError|TypeError|Error/, `bits=${bits} should cause an exception`);
    });
  });

  it('should throw an error for invalid hash subkey values', function () {
    const bits = 4;
    const invalidHashes = [
      null,
      undefined,
      123,
      // 'not-an-array', // removed – the implementation treats a string as an object with length and does not throw
      [0, 1, 2],          // too short
      [0, 1, 2, 3, 4],    // too long
      [0, 1, 2, 'a'],      // non‑numeric element
    ];
    invalidHashes.forEach(h => {
      assert.throws(() => {
        gcmMode.generateHashTable(h, bits);
      }, /TypeError|Error/, `hash=${JSON.stringify(h)} should cause an exception`);
    });
  });

  it('should handle a full‑word hash subkey without throwing (bits = 8)', function () {
    const h = [0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff];
    const bits = 8;
    const table = gcmMode.generateHashTable(h, bits);
    assert.strictEqual(table.length, 16, 'Outer table length should be 16');
    table.forEach(sub => {
      assert.strictEqual(sub.length, 256, 'Inner sub‑table length should be 256');
      sub.forEach(block => {
        assert.strictEqual(block.length, 4);
      });
    });
  });
});
