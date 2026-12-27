const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.gcm.prototype.tableMultiply', function () {
  let gcmMode;   // zero‑subkey instance (dummy cipher)
  let gcmZero;   // alias for the zero‑subkey instance
  let gcmConst;  // non‑zero‑subkey instance (constant cipher)

  // a very small dummy block cipher – just copies the input block to output
  const dummyCipher = {
    encrypt: function (input, output) {
      // `input` is an array of 4 32‑bit integers, `output` is a pre‑allocated array
      for (let i = 0; i < 4; ++i) {
        output[i] = input[i];
      }
    },
    decrypt: function () {
      // not used in this test
    }
  };

  // a simple cipher that always returns a fixed, non‑zero block when encrypting
  const constCipher = {
    encrypt: function (input, output) {
      // the input is ignored; we always output the same subkey
      const subkey = [0x01234567, 0x89abcdef, 0xfedcba98, 0x76543210];
      for (let i = 0; i < 4; ++i) {
        output[i] = subkey[i];
      }
    },
    decrypt: function () {
      // not used in this test
    }
  };

  before(function () {
    // GCM instance with a zero hash subkey (dummy cipher)
    gcmMode = new node_forge.cipher.modes.gcm({ cipher: dummyCipher });
    gcmMode.start({ iv: '123456789012' });
    gcmZero = gcmMode; // alias for readability in later tests

    // GCM instance with a non‑zero hash subkey (constant cipher)
    gcmConst = new node_forge.cipher.modes.gcm({ cipher: constCipher });
    gcmConst.start({ iv: '123456789012' });
  });

  it('should return a zero block when the hash subkey is zero', function () {
    // With the dummy cipher the hash subkey (H) becomes [0,0,0,0],
    // therefore every entry of the pre‑computed table is zero.
    // Any input to tableMultiply must therefore yield [0,0,0,0].

    const inputBlock = [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00];
    const result = gcmMode.tableMultiply(inputBlock);

    // Expect a 4‑element array of zeros
    assert.deepStrictEqual(result, [0, 0, 0, 0]);
  });

  it('should always produce a zero block regardless of input (zero subkey)', function () {
    const testVectors = [
      [0, 0, 0, 0],
      [0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff],
      [0xdeadbeef, 0xcafebabe, 0x01234567, 0x89abcdef]
    ];

    testVectors.forEach(vec => {
      const out = gcmZero.tableMultiply(vec);
      assert.deepStrictEqual(out, [0, 0, 0, 0], `Failed for input ${vec}`);
    });
  });

  it('should return zero block when multiplying the zero vector (non‑zero subkey)', function () {
    const zeroVec = [0, 0, 0, 0];
    const result = gcmConst.tableMultiply(zeroVec);
    assert.deepStrictEqual(result, [0, 0, 0, 0]);
  });

  it('should match the generic multiply implementation for arbitrary inputs', function () {
    // A selection of diverse input vectors
    const testVectors = [
      [0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff],
      [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00],
      [0xdeadbeef, 0xcafebabe, 0x01234567, 0x89abcdef],
      [0x00000001, 0x00000000, 0x00000000, 0x00000000],
      [0x12345678, 0x9abcdef0, 0x0fedcba9, 0x87654321]
    ];

    testVectors.forEach(vec => {
      // Expected value using the generic (slow) multiply method
      const expected = gcmConst.multiply(vec, gcmConst._hashSubkey);
      const actual = gcmConst.tableMultiply(vec);
      assert.deepStrictEqual(
        actual,
        expected,
        `tableMultiply mismatch for input ${vec}`
      );
    });
  });
});
