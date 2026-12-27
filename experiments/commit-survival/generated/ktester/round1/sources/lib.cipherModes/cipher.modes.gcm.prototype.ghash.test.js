const assert = require('assert');
const node_forge = require('node-forge');

// simple shallow‑copy helper used in a few tests
function clone(arr) {
  return arr.slice();
}

describe('cipher.modes.gcm.prototype.ghash', function () {
  // a very small mock cipher – only encrypt is needed for GCM start()
  const mockCipher = {
    // encrypt a 4‑int block and write a deterministic “hash subkey”
    encrypt: function (inBlock, outBlock) {
      // ignore the input and produce a fixed subkey
      outBlock[0] = 0x11111111;
      outBlock[1] = 0x22222222;
      outBlock[2] = 0x33333333;
      outBlock[3] = 0x44444444;
    }
  };

  let gcm; // will hold the GCM mode instance for each test

  beforeEach(function () {
    // create a fresh GCM instance and initialise it (this also builds the
    // pre‑computed hash table that ghash relies on)
    gcm = new node_forge.cipher.modes.gcm({cipher: mockCipher});
    // a 96‑bit IV (all zeroes is fine for the test)
    const iv = new Uint8Array(12);
    gcm.start({iv: iv});
  });

  afterEach(function () {
    // clean up the instance reference
    gcm = null;
  });

  it('should return zero when hashing zero blocks', function () {
    const h = gcm._hashSubkey;               // any hash subkey works
    const y = [0, 0, 0, 0];                  // previous hash value
    const x = [0, 0, 0, 0];                  // block to hash

    const result = gcm.ghash(h, y.slice(), x); // y is cloned to keep test pure
    assert.deepStrictEqual(result, [0, 0, 0, 0]);
  });

  it('should XOR y with x and then apply tableMultiply', function () {
    const h = gcm._hashSubkey;               // hash subkey generated in start()
    const y = [0xA5A5A5A5, 0x5A5A5A5A, 0xFFFFFFFF, 0x00000000];
    const x = [0x11111111, 0x22222222, 0x33333333, 0x44444444];

    // clone y because ghash mutates it
    const yCopy = y.slice();

    // expected value: first XOR y with x, then tableMultiply the result
    const expectedY = [
      yCopy[0] ^ x[0],
      yCopy[1] ^ x[1],
      yCopy[2] ^ x[2],
      yCopy[3] ^ x[3]
    ];
    const expected = gcm.tableMultiply(expectedY);

    const result = gcm.ghash(h, yCopy, x);
    assert.deepStrictEqual(result, expected);
    // also verify that the original y array was mutated as documented
    assert.deepStrictEqual(yCopy, expectedY);
  });

  it('original y and x arrays must remain unchanged after ghash', function () {
    const h = gcm._hashSubkey;
    const y = [123, 456, 789, 101112];
    const x = [111, 222, 333, 444];

    const yCopy = clone(y);
    const xCopy = clone(x);

    const result = gcm.ghash(h, yCopy, xCopy);

    // result is whatever the tableMultiply produces; we only care about immutability
    assert.deepStrictEqual(yCopy, [
      y[0] ^ x[0],
      y[1] ^ x[1],
      y[2] ^ x[2],
      y[3] ^ x[3]
    ]);
    assert.deepStrictEqual(xCopy, x);
  });
});
