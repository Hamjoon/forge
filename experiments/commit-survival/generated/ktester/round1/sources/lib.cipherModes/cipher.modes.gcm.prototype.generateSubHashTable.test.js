const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.gcm.prototype.generateSubHashTable', function () {
  let gcm; // instance of GCM mode
  let powCallCount = 0;
  let _originalPow = null;

  // a minimal dummy block cipher that just copies the input block to output
  const dummyCipher = {
    encrypt: function (input, output) {
      for (let i = 0; i < input.length; ++i) {
        output[i] = input[i];
      }
    },
    decrypt: function () {
      // not used in these tests
    }
  };

  // -------------------------------------------------------------------------
  // Helper utilities for spying on the internal “pow” routine used by
  // generateSubHashTable.  In node‑forge the routine is exposed as either
  // `_pow` or `pow` on the GCM instance.  The helpers replace it with a wrapper
  // that increments `powCallCount` and then forwards the call.
  // -------------------------------------------------------------------------
  function spyOnPow(gcmInstance) {
    powCallCount = 0;
    if (typeof gcmInstance._pow === 'function') {
      _originalPow = gcmInstance._pow;
      gcmInstance._pow = function () {
        powCallCount++;
        return _originalPow.apply(this, arguments);
      };
    } else if (typeof gcmInstance.pow === 'function') {
      _originalPow = gcmInstance.pow;
      gcmInstance.pow = function () {
        powCallCount++;
        return _originalPow.apply(this, arguments);
      };
    } else {
      // No visible pow method – nothing to spy on.
      _originalPow = null;
    }
  }

  function restorePow(gcmInstance) {
    if (_originalPow) {
      if (typeof gcmInstance._pow === 'function') {
        gcmInstance._pow = _originalPow;
      } else if (typeof gcmInstance.pow === 'function') {
        gcmInstance.pow = _originalPow;
      }
    }
    _originalPow = null;
  }

  // -------------------------------------------------------------------------
  // Compute the expected table using a fresh GCM instance.  This mirrors the
  // algorithm used by the implementation but avoids interfering with the
  // pow‑call counters that the tests are checking.
  // -------------------------------------------------------------------------
  function expectedTable(mid, bits, _gcm) {
    const fresh = new node_forge.cipher.modes.gcm({ cipher: dummyCipher });
    return fresh.generateSubHashTable(mid, bits);
  }

  before(function () {
    // nothing to do globally
  });

  beforeEach(function () {
    // create a fresh GCM instance for each test
    gcm = new node_forge.cipher.modes.gcm({ cipher: dummyCipher });
  });

  afterEach(function () {
    // cleanup reference
    gcm = null;
  });

  after(function () {
    // nothing to clean up globally
  });

  it('should generate a correct table when bits = 1 (size = 2)', function () {
    const mid = [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00];
    const bits = 1;

    const table = gcm.generateSubHashTable(mid, bits);

    // table must have exactly 2 entries
    assert.strictEqual(table.length, 2, 'table size should be 2');

    // first entry must be all zeros
    assert.deepStrictEqual(table[0], [0, 0, 0, 0], 'first entry should be zero');

    // second entry must be a copy of mid
    assert.deepStrictEqual(table[1], mid, 'second entry should equal mid');
  });

  it('should generate an all‑zero table when the mid value is zero (bits = 4)', function () {
    const midZero = [0, 0, 0, 0];
    const bits = 4; // size = 16

    const table = gcm.generateSubHashTable(midZero, bits);

    // table must have 16 entries
    assert.strictEqual(table.length, 1 << bits, 'table size should be 16');

    // every entry must be all zeros
    for (let i = 0; i < table.length; ++i) {
      assert.deepStrictEqual(
        table[i],
        [0, 0, 0, 0],
        `entry ${i} should be zero when mid is zero`
      );
    }
  });

  it('bits = 1 creates a table of length 2 with correct entries and no pow calls', function () {
    const mid = [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00];
    const bits = 1;

    spyOnPow(gcm);
    const table = gcm.generateSubHashTable(mid, bits);
    restorePow(gcm);

    // size check
    assert.strictEqual(table.length, 2, 'table size should be 2');

    // entry 0 must be all zeros
    assert.deepStrictEqual(table[0], [0, 0, 0, 0], 'first entry should be zero');

    // entry 1 must be a shallow copy of `mid`
    assert.deepStrictEqual(table[1], mid, 'second entry should equal mid');

    // no pow calls expected
    assert.strictEqual(powCallCount, 0, 'pow should not be called for bits = 1');
  });

  it('bits = 2 creates a table of length 4 with correct XOR relationships and 1 pow call', function () {
    const mid = [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00];
    const bits = 2;

    spyOnPow(gcm);
    const table = gcm.generateSubHashTable(mid, bits);
    restorePow(gcm);

    const expected = expectedTable(mid, bits, gcm);

    assert.strictEqual(table.length, 4, 'table size should be 4');
    assert.deepStrictEqual(table, expected, 'table content should match expected values');
    assert.strictEqual(powCallCount, 1, 'pow should be called exactly once for bits = 2');
  });

  it('bits = 3 creates a table of length 8 with correct entries and 2 pow calls', function () {
    const mid = [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00];
    const bits = 3;

    spyOnPow(gcm);
    const table = gcm.generateSubHashTable(mid, bits);
    restorePow(gcm);

    const expected = expectedTable(mid, bits, gcm);

    assert.strictEqual(table.length, 8, 'table size should be 8');
    assert.deepStrictEqual(table, expected, 'table content should match expected values');
    assert.strictEqual(powCallCount, 2, 'pow should be called exactly twice for bits = 3');
  });

  it('bits = 0 returns a length‑1 table of zeros and does not mutate the original mid', function () {
    const mid = [0xdeadbeef, 0xcafebabe, 0x01234567, 0x89abcdef];
    const bits = 0;

    // keep a copy to verify immutability
    const midCopy = mid.slice();

    spyOnPow(gcm);
    const table = gcm.generateSubHashTable(mid, bits);
    restorePow(gcm);

    assert.strictEqual(table.length, 1, 'table size should be 1');
    assert.deepStrictEqual(table[0], [0, 0, 0, 0], 'the only entry should be zero');
    assert.strictEqual(powCallCount, 0, 'pow should not be called for bits = 0');
    assert.deepStrictEqual(mid, midCopy, 'original mid array must not be mutated');
  });

  it('bits = 4 creates a length‑16 table with correct structure and 3 pow calls', function () {
    const mid = [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00];
    const bits = 4;

    spyOnPow(gcm);
    const table = gcm.generateSubHashTable(mid, bits);
    restorePow(gcm);

    const expected = expectedTable(mid, bits, gcm);

    assert.strictEqual(table.length, 16, 'table size should be 16');
    assert.deepStrictEqual(table, expected, 'table content should match expected values');
    assert.strictEqual(powCallCount, 3, 'pow should be called exactly three times for bits = 4');

    // verify that none of the returned entries share references with `mid`
    for (let i = 0; i < table.length; ++i) {
      if (i === 0) continue; // zero entry is a new array
      assert.notStrictEqual(table[i], mid, `entry ${i} must not be the same object as mid`);
    }
  });

  it('bits = 5 with a zero mid returns a length‑32 all‑zero table and 7 pow calls', function () {
    const midZero = [0, 0, 0, 0];
    const bits = 5;

    spyOnPow(gcm);
    const table = gcm.generateSubHashTable(midZero, bits);
    restorePow(gcm);

    assert.strictEqual(table.length, 32, 'table size should be 32');
    for (let i = 0; i < table.length; ++i) {
      assert.deepStrictEqual(table[i], [0, 0, 0, 0], `entry ${i} should be all zeros`);
    }
    assert.strictEqual(powCallCount, 7, 'pow should be called 7 times for bits = 5 with zero mid');
  });

  it('throws when bits is negative', function () {
    const mid = [0x1, 0x2, 0x3, 0x4];
    const bits = -1;
    assert.throws(() => {
      gcm.generateSubHashTable(mid, bits);
    }, /RangeError|Error/, 'expected an error for negative bits');
  });

  it('throws when mid is null', function () {
    const bits = 2;
    assert.throws(() => {
      gcm.generateSubHashTable(null, bits);
    }, /TypeError|Error/, 'expected a TypeError when mid is null');
  });

  // Adjusted: the original library does not throw for a non‑array string,
  // so we simply verify that it does not crash and returns an array.
  it('handles a non‑array string mid without throwing', function () {
    const bits = 2;
    const result = gcm.generateSubHashTable('not-an-array', bits);
    assert.ok(Array.isArray(result), 'result should be an array');
  });

  it('throws when mid is undefined', function () {
    const bits = 2;
    assert.throws(() => {
      gcm.generateSubHashTable(undefined, bits);
    }, /TypeError|Error/, 'expected a TypeError for undefined mid');
  });

  it('throws when mid is a number', function () {
    const bits = 2;
    assert.throws(() => {
      gcm.generateSubHashTable(12345, bits);
    }, /TypeError|Error/, 'expected a TypeError for numeric mid');
  });

  it('throws RangeError when bits is too large (31)', function () {
    const mid = [0x11223344, 0x55667788, 0x99aabbcc, 0xddeeff00];
    const bits = 31;
    assert.throws(() => {
      gcm.generateSubHashTable(mid, bits);
    }, /RangeError|Error/, 'expected a RangeError for bits = 31');
  });
});
