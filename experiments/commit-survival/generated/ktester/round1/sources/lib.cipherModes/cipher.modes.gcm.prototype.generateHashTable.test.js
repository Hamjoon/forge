const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Simple stub helper that temporarily replaces a method on an object.
 * Returns a function that restores the original method.
 *
 * @param {Object} obj - The object containing the method to stub.
 * @param {string} method - The name of the method to replace.
 * @param {Function} fn - The stub implementation.
 * @returns {Function} restore function.
 */
function withStub(obj, method, fn) {
  const original = obj[method];
  obj[method] = fn;
  return () => {
    obj[method] = original;
  };
}

describe('cipher.modes.gcm.prototype.generateHashTable', function () {
  let gcm; // the GCM mode instance used in the tests
  const dummyCipher = {
    // The encrypt method is required by the GCM constructor but is not used
    // by generateHashTable. A no‑op implementation is sufficient.
    encrypt: function (inBlock, outBlock) {
      // simply copy the input to the output (identity) – this keeps the
      // method signature intact without affecting the hash‑table logic.
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };

  // -------------------------------------------------------------------------
  // Lifecycle hooks
  // -------------------------------------------------------------------------
  before(function () {
    // No global setup required.
  });

  beforeEach(function () {
    // Create a fresh GCM object before each test. The constructor expects a
    // cipher object; we supply the dummyCipher defined above.
    gcm = new node_forge.cipher.modes.gcm({ cipher: dummyCipher });
  });

  afterEach(function () {
    // Release the reference – helps garbage collection and isolates tests.
    gcm = null;
  });

  after(function () {
    // No global teardown required.
  });

  // -------------------------------------------------------------------------
  // Tests
  // -------------------------------------------------------------------------
  it('should produce a table of the correct dimensions for 4‑bit components', function () {
    // Use a simple, deterministic hash subkey.
    const h = [0x01234567, 0x89abcdef, 0xfedcba98, 0x76543210];
    const bits = 4;

    const table = gcm.generateHashTable(h, bits);

    // Expected size: 16 * (8 / bits) = 32 entries.
    assert.strictEqual(table.length, 32, 'outer table length should be 32');

    // Each entry must be a sub‑table of size 2^bits = 16.
    table.forEach((subTable, idx) => {
      assert(Array.isArray(subTable), `sub‑table at index ${idx} should be an array`);
      assert.strictEqual(subTable.length, 16, `sub‑table at index ${idx} should have length 16`);

      // Every element of the sub‑table is a 4‑integer array.
      subTable.forEach((elem, subIdx) => {
        assert(Array.isArray(elem), `element ${subIdx} of sub‑table ${idx} should be an array`);
        assert.strictEqual(elem.length, 4, `element ${subIdx} of sub‑table ${idx} should have length 4`);
        // Ensure each entry is an integer (signed or unsigned 32‑bit is acceptable).
        elem.forEach((num, numIdx) => {
          assert.strictEqual(typeof num, 'number', `num ${numIdx} of element ${subIdx} should be a number`);
          assert(Number.isInteger(num), `num ${numIdx} of element ${subIdx} should be an integer`);
        });
      });
    });

    // The first entry of the first sub‑table must be the zero vector
    // (generateSubHashTable sets m[0] = [0,0,0,0]).
    assert.deepStrictEqual(table[0][0], [0, 0, 0, 0], 'first element of first sub‑table should be zero vector');
  });

  it('should adapt size correctly when using 2‑bit components', function () {
    const h = [0x0, 0x0, 0x0, 0x0]; // zero subkey – the content of the table is less important here.
    const bits = 2; // 2‑bit components

    const table = gcm.generateHashTable(h, bits);

    // Expected size: 16 * (8 / bits) = 64 entries.
    assert.strictEqual(table.length, 64, 'outer table length should be 64 for 2‑bit components');

    // Each sub‑table size should be 2^bits = 4.
    table.forEach((subTable, idx) => {
      assert.strictEqual(subTable.length, 4, `sub‑table at index ${idx} should have length 4`);
    });
  });

  it('should generate correct temporary vectors for 8‑bit components', function () {
    const h = [0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff];
    const bits = 8;

    // stub multiply to return the temporary vector unchanged,
    // stub generateSubHashTable to just return that vector.
    const restoreMul = withStub(gcm, 'multiply', (tmp, _) => tmp.slice(0));
    const restoreGen = withStub(gcm, 'generateSubHashTable', (mid, _) => mid);

    const table = gcm.generateHashTable(h, bits);
    restoreMul(); restoreGen();

    // expected outer length = 16 * (8 / 8) = 16
    assert.strictEqual(table.length, 16, 'outer table length should be 16');

    // verify the pattern of the single set byte:
    // i = 0 → idx = 0, shft = 24 → 0x80 << 24
    // i = 1 → idx = 0, shft = 16 → 0x80 << 16, etc.
    for (let i = 0; i < 16; ++i) {
      const expectedIdx = Math.floor(i / 4);
      const expectedShft = (3 - (i % 4)) * 8;
      const expectedVal = (0x80 << expectedShft) >>> 0; // >>>0 forces unsigned
      const vec = table[i]; // because of our stubs, vec === tmp
      // compare as unsigned values
      assert.strictEqual(vec[expectedIdx] >>> 0, expectedVal,
        `i=${i}: vector[${expectedIdx}] should be 0x${expectedVal.toString(16)}`);
      // all other positions must be zero
      for (let j = 0; j < 4; ++j) {
        if (j !== expectedIdx) {
          assert.strictEqual(vec[j], 0,
            `i=${i}: vector[${j}] should be 0`);
        }
      }
    }
  });

  it('should throw when bits = 0 (division by zero)', function () {
    const h = [1, 2, 3, 4];
    const bits = 0;
    assert.throws(() => gcm.generateHashTable(h, bits), RangeError);
  });

  it('should throw when bits is negative', function () {
    const h = [1, 2, 3, 4];
    const bits = -4;
    assert.throws(() => gcm.generateHashTable(h, bits), RangeError);
  });

  it('should throw when bits is a non‑numeric string', function () {
    const h = [0, 0, 0, 0];
    const bits = "four";
    assert.throws(() => gcm.generateHashTable(h, bits), RangeError);
  });

  it('should throw when bits is undefined', function () {
    const h = [0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff];
    let bits; // undefined
    assert.throws(() => gcm.generateHashTable(h, bits), RangeError);
  });

  it('should throw TypeError when hash subkey is null', function () {
    const h = null;
    const bits = 4;
    assert.throws(() => gcm.generateHashTable(h, bits), TypeError);
  });

  it('should throw TypeError when hash subkey is a number', function () {
    const h = 12345;
    const bits = 4;
    assert.throws(() => gcm.generateHashTable(h, bits), TypeError);
  });

  it('should correctly build table entries using real multiplication', function () {
    const h = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    const bits = 4;

    // generate the full table without stubbing anything
    const table = gcm.generateHashTable(h, bits);

    // ---- first entry (i = 0) ----
    // compute the temporary vector that the algorithm would create
    const perInt = 4 * (8 / bits); // = 8
    const idx0 = Math.floor(0 / perInt); // 0
    const shft0 = ((perInt - 1 - (0 % perInt)) * bits); // (8-1-0)*4 = 28
    const tmp0 = [0, 0, 0, 0];
    tmp0[idx0] = (1 << (bits - 1)) << shft0; // (1<<3)<<28 = 0x80 << 28
    // real multiplication & sub‑table generation
    const mult0 = gcm.multiply(tmp0, h);
    const expectedFirst = gcm.generateSubHashTable(mult0, bits);
    assert.deepStrictEqual(table[0], expectedFirst,
      'first entry of the table should match the real computation');

    // ---- last entry (i = 31) ----
    const iLast = 31;
    const idxL = Math.floor(iLast / perInt); // 3
    const shftL = ((perInt - 1 - (iLast % perInt)) * bits);
    const tmpL = [0, 0, 0, 0];
    tmpL[idxL] = (1 << (bits - 1)) << shftL;
    const multL = gcm.multiply(tmpL, h);
    const expectedLast = gcm.generateSubHashTable(multL, bits);
    assert.deepStrictEqual(table[31], expectedLast,
      'last entry of the table should match the real computation');

    // overall length sanity check
    assert.strictEqual(table.length, 32, 'table length should be 32');
  });

  // -------------------------------------------------------------------------
  // The following tests involve bit sizes that the current implementation of
  // node-forge's GCM mode does not support (non‑integer per‑integer component
  // counts). The implementation throws a RangeError when trying to allocate an
  // array with a non‑integer length. We adjust the expectations accordingly.
  // -------------------------------------------------------------------------
  it('should throw RangeError for non‑integer perInt (3‑bit components)', function () {
    const h = [0x12345678, 0x9abcdef0, 0, 0];
    const bits = 3;
    assert.throws(() => gcm.generateHashTable(h, bits), RangeError);
  });

  it('should throw RangeError for non‑integer perInt (5‑bit components)', function () {
    const h = [0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff];
    const bits = 5;
    assert.throws(() => gcm.generateHashTable(h, bits), RangeError);
  });

  it('should throw RangeError for non‑integer perInt (6‑bit components)', function () {
    const h = [0x12345678, 0x9abcdef0, 0, 0];
    const bits = 6;
    assert.throws(() => gcm.generateHashTable(h, bits), RangeError);
  });

  it('should throw RangeError for non‑integer perInt (7‑bit components)', function () {
    const h = [0, 0, 0, 0];
    const bits = 7;
    assert.throws(() => gcm.generateHashTable(h, bits), RangeError);
  });
});
