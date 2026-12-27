const assert = require('assert');
const node_forge = require('node-forge');

// helper for XORing two 4‑element Uint32 arrays (used in several tests)
const xor = (a, b) => [
  a[0] ^ b[0],
  a[1] ^ b[1],
  a[2] ^ b[2],
  a[3] ^ b[3]
];

describe('cipher.modes.gcm.prototype.generateSubHashTable', function () {
  let gcmMode;

  // a minimal cipher stub – encrypt just copies the input block to output
  const dummyCipher = {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };

  beforeEach(function () {
    // create a fresh GCM mode instance for each test
    gcmMode = new node_forge.cipher.modes.gcm({ cipher: dummyCipher });
  });

  afterEach(function () {
    // release the instance
    gcmMode = null;
  });

  it('should generate a correct 4‑bit sub‑hash table', function () {
    const mid = [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00];
    const bits = 4;

    const table = gcmMode.generateSubHashTable(mid, bits);

    // basic size / shape checks
    assert.strictEqual(table.length, 1 << bits, 'table length should be 16');
    assert.deepStrictEqual(table[0], [0, 0, 0, 0], 'entry 0 must be all zeros');
    assert.deepStrictEqual(table[8], mid, 'entry 8 (half) must equal the mid value');

    // verify the power‑of‑two chain (pow) is correct:
    const powMid = [];
    gcmMode.pow(mid, powMid);
    assert.deepStrictEqual(table[4], powMid, 'entry 4 should be pow(mid)');

    const pow4 = [];
    gcmMode.pow(powMid, pow4);
    assert.deepStrictEqual(table[2], pow4, 'entry 2 should be pow(entry 4)');

    const pow2 = [];
    gcmMode.pow(pow4, pow2);
    assert.deepStrictEqual(table[1], pow2, 'entry 1 should be pow(entry 2)');

    // verify that each entry in the upper half is the XOR of the
    // corresponding lower‑half entry and the mid value.
    for (let i = 1; i < (1 << bits) / 2; ++i) {
      const expected = xor(table[i], mid);
      assert.deepStrictEqual(table[i + (1 << (bits - 1))], expected,
        `entry ${i + (1 << (bits - 1))} should be xor(entry ${i}, mid)`);
    }
  });
});
