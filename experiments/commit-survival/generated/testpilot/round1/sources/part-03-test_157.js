let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.gcm.prototype.multiply', function(done) {
    // Helper: convert 4‑word big‑endian array <-> BigInt
    function arrToBigInt(arr) {
      return (BigInt(arr[0]) << 96n) |
             (BigInt(arr[1]) << 64n) |
             (BigInt(arr[2]) << 32n) |
             BigInt(arr[3]);
    }
    function bigIntToArr(num) {
      const mask = 0xffffffffn;
      return [
        Number((num >> 96n) & mask),
        Number((num >> 64n) & mask),
        Number((num >> 32n) & mask),
        Number(num & mask)
      ];
    }

    // Reference implementation of GF(2^128) multiplication (GCM)
    const R = 0xe1000000000000000000000000000000n; // reduction polynomial
    function referenceMultiply(xArr, yArr) {
      let x = arrToBigInt(xArr);
      let y = arrToBigInt(yArr);
      let Z = 0n;
      let V = y;

      // Process bits from most‑significant (i = 0) to least‑significant (i = 127)
      for (let i = 0; i < 128; ++i) {
        // test bit i of x (big‑endian)
        if ((x >> (127n - BigInt(i))) & 1n) {
          Z ^= V;
        }
        // shift V right by one, conditionally xor with R
        if (V & 1n) {
          V = (V >> 1n) ^ R;
        } else {
          V = V >> 1n;
        }
      }
      return bigIntToArr(Z);
    }

    // Create a GCM mode instance to expose the prototype method
    const gcm = new node_forge.cipher.modes.gcm();

    /**
     * Wrapper around the internal `multiply` that makes sure the inputs are
     * Uint32Array (as expected by node‑forge) and returns a plain JS array.
     */
    function multiplyWrapper(x, y) {
      // node‑forge expects Uint32Array (big‑endian).  Using a typed array avoids
      // the weird behaviour we observed when passing plain arrays.
      const xTyped = new Uint32Array(x);
      const yTyped = new Uint32Array(y);
      const resultTyped = gcm.multiply(xTyped, yTyped);
      // `resultTyped` is a Uint32Array; convert it back to a normal array.
      return Array.from(resultTyped);
    }

    // Test vectors (array of [x, y] pairs)
    const testVectors = [
      // Zero cases
      {x: [0,0,0,0], y: [0,0,0,0]},
      {x: [0,0,0,0], y: [0x12345678,0x9abcdef0,0x13579bdf,0x2468ace0]},
      {x: [0xdeadbeef,0xfeedc0de,0x12345678,0x9abcdef0], y: [0,0,0,0]},
      // Random non‑zero cases
      {x: [0x66e94bd4,0xef8a2c3b,0x884cfa59,0xca342b2e],
       y: [0x0388dace,0x60b6a392,0xf328c2b9,0x71b2fe78]},
      {x: [0xffffffff,0xffffffff,0xffffffff,0xffffffff],
       y: [0x00000001,0x00000000,0x00000000,0x00000000]},
      {x: [0x01234567,0x89abcdef,0xfedcba98,0x76543210],
       y: [0x0f1e2d3c,0x4b5a6978,0x87766554,0x33221100]}
    ];

    // Run each test vector
    testVectors.forEach(({x, y}) => {
      const expected = referenceMultiply(x, y);
      const actual = multiplyWrapper(x.slice(), y.slice()); // use copies to avoid mutation
      assert.deepStrictEqual(actual, expected,
        `multiply(${JSON.stringify(x)}, ${JSON.stringify(y)}) failed`);
    });

    // Additional property: commutativity (a*b == b*a) for a few random pairs
    const extraPairs = [
      {a: [0x11111111,0x22222222,0x33333333,0x44444444],
       b: [0x55555555,0x66666666,0x77777777,0x88888888]},
      {a: [0xdeadbeef,0xdeadbeef,0xdeadbeef,0xdeadbeef],
       b: [0x12345678,0x9abcdef0,0x0fedcba9,0x87654321]}
    ];
    extraPairs.forEach(({a, b}) => {
      const ab = multiplyWrapper(a.slice(), b.slice());
      const ba = multiplyWrapper(b.slice(), a.slice());
      assert.deepStrictEqual(ab, ba,
        `commutativity failed for ${JSON.stringify(a)} * ${JSON.stringify(b)}`);
    });

    done();
  });
});