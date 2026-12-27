const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to create a mock buffer that mimics the subset of the forge ByteBuffer
 * API used by `cbcMode.pad`. It records the arguments passed to `fillWithByte`
 * so the tests can assert on them.
 *
 * @param {number|function|string} lenOrFn – a numeric length, a function that
 *   returns the length (or throws), or a non‑numeric value for testing.
 * @param {Object} [opts] – optional behaviours.
 * @param {boolean} [opts.omitFill] – if true, the returned object will not
 *   have a `fillWithByte` method (used to test TypeError handling).
 * @param {Error} [opts.fillThrows] – if provided, `fillWithByte` will throw
 *   this error.
 * @returns {Object} mock buffer.
 */
function mockBuffer(lenOrFn, opts = {}) {
  const record = { byte: null, count: null };
  const buffer = {
    // expose the record for the test assertions
    _record: record,
    // length() may be a number, a function that returns a number / throws,
    // or any other value (e.g., a string) to simulate non‑numeric returns.
    length() {
      if (typeof lenOrFn === 'function') {
        return lenOrFn();
      }
      return lenOrFn;
    },
    // at() is not used by the pad implementation but we provide a stub
    at() {
      return undefined;
    }
  };

  // Only add fillWithByte when the test does not request it to be omitted.
  if (!opts.omitFill) {
    buffer.fillWithByte = function (byte, count) {
      if (opts.fillThrows) {
        throw opts.fillThrows;
      }
      record.byte = byte;
      record.count = count;
    };
  }

  return buffer;
}

describe('cipher.modes.cbc.prototype.pad', function () {
  // dummy cipher needed only to construct the CBC mode object;
  // its encrypt/decrypt methods are never called by `pad`.
  const dummyCipher = {
    encrypt: function () { /* no‑op */ },
    decrypt: function () { /* no‑op */ }
  };

  let cbcMode; // instance of CBC mode
  const blockSize = 16; // default block size used by the implementation

  before(function () {
    // Create a CBC mode instance once for the whole suite.
    cbcMode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
  });

  it('should add a full‑block PKCS#7 padding when input length equals blockSize', function () {
    const input = node_forge.util.createBuffer();
    input.putBytes('A'.repeat(blockSize)); // 16 bytes of data

    const result = cbcMode.pad(input, {});

    assert.strictEqual(result, true, 'pad should return true');
    assert.strictEqual(
      input.length(),
      blockSize * 2,
      'buffer length should be doubled after full‑block padding'
    );

    const paddingByte = input.at(input.length() - 1);
    assert.strictEqual(paddingByte, blockSize, 'last padding byte should equal blockSize (16)');

    for (let i = 0; i < blockSize; ++i) {
      assert.strictEqual(
        input.at(input.length() - 1 - i),
        blockSize,
        `padding byte ${i} should be ${blockSize}`
      );
    }
  });

  it('should add PKCS#7 padding for a partial block', function () {
    const partialLen = 9; // any length < blockSize
    const input = node_forge.util.createBuffer();
    input.putBytes('B'.repeat(partialLen)); // 9 bytes of data

    const result = cbcMode.pad(input, {});

    assert.strictEqual(result, true, 'pad should return true');

    const expectedPad = blockSize - partialLen; // 7 bytes
    assert.strictEqual(
      input.length(),
      blockSize,
      'buffer length should be exactly one block after padding'
    );

    const paddingByte = input.at(input.length() - 1);
    assert.strictEqual(paddingByte, expectedPad, `padding byte should equal ${expectedPad}`);

    for (let i = 0; i < expectedPad; ++i) {
      assert.strictEqual(
        input.at(input.length() - 1 - i),
        expectedPad,
        `padding byte ${i} should be ${expectedPad}`
      );
    }
  });

  // -------------------------------------------------------------------------
  // Tests that use the mockBuffer helper to validate internal calls to
  // fillWithByte and error handling.
  // -------------------------------------------------------------------------

  it('adds a full‑block PKCS#7 padding when input length equals blockSize (mock)', function () {
    const buf = mockBuffer(blockSize);
    const result = cbcMode.pad(buf, {});
    assert.strictEqual(result, true);
    assert.strictEqual(buf._record.byte, blockSize);
    assert.strictEqual(buf._record.count, blockSize);
  });

  it('adds PKCS#7 padding for a partial block (length < blockSize) (mock)', function () {
    const inputLen = 10;
    const expectedPad = blockSize - inputLen; // 6
    const buf = mockBuffer(inputLen);
    const result = cbcMode.pad(buf, {});
    assert.strictEqual(result, true);
    assert.strictEqual(buf._record.byte, expectedPad);
    assert.strictEqual(buf._record.count, expectedPad);
  });

  it('adds a full‑block padding when input length is zero', function () {
    const buf = mockBuffer(0);
    const result = cbcMode.pad(buf, {});
    assert.strictEqual(result, true);
    assert.strictEqual(buf._record.byte, blockSize);
    assert.strictEqual(buf._record.count, blockSize);
  });

  it('respects a custom blockSize (8) when padding a partial block', function () {
    const customBlockSize = 8;
    const customCbc = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: customBlockSize
    });
    const inputLen = 5;
    const expectedPad = customBlockSize - inputLen; // 3
    const buf = mockBuffer(inputLen);
    const result = customCbc.pad(buf, {});
    assert.strictEqual(result, true);
    assert.strictEqual(buf._record.byte, expectedPad);
    assert.strictEqual(buf._record.count, expectedPad);
  });

  it('passes a negative padding value when input length exceeds blockSize', function () {
    const overLen = 20; // > 16
    const expectedPad = blockSize - overLen; // -4
    const buf = mockBuffer(overLen);
    const result = cbcMode.pad(buf, {});
    assert.strictEqual(result, true);
    assert.strictEqual(buf._record.byte, expectedPad);
    assert.strictEqual(buf._record.count, expectedPad);
  });

  it('works when the options argument is omitted', function () {
    const inputLen = 12;
    const expectedPad = blockSize - inputLen; // 4
    const buf = mockBuffer(inputLen);
    const result = cbcMode.pad(buf); // no second argument
    assert.strictEqual(result, true);
    assert.strictEqual(buf._record.byte, expectedPad);
    assert.strictEqual(buf._record.count, expectedPad);
  });

  it('throws TypeError when input is null', function () {
    assert.throws(() => {
      cbcMode.pad(null, {});
    }, TypeError);
  });

  it('throws TypeError when input lacks a length() method', function () {
    const badInput = {};
    assert.throws(() => {
      cbcMode.pad(badInput, {});
    }, TypeError);
  });

  it('propagates an error thrown by input.length()', function () {
    const err = new Error('length failure');
    const buf = mockBuffer(() => {
      throw err;
    });
    assert.throws(() => {
      cbcMode.pad(buf, {});
    }, err);
  });

  it('throws TypeError when input.fillWithByte is undefined', function () {
    const buf = mockBuffer(10, { omitFill: true });
    assert.throws(() => {
      cbcMode.pad(buf, {});
    }, TypeError);
  });

  it('propagates an error thrown by fillWithByte()', function () {
    const err = new Error('fill failure');
    const buf = mockBuffer(8, { fillThrows: err });
    assert.throws(() => {
      cbcMode.pad(buf, {});
    }, err);
  });

  it('handles non-numeric length by resulting in NaN padding', function () {
    const buf = mockBuffer('invalid');
    const result = cbcMode.pad(buf, {});
    assert.strictEqual(result, true);
    assert.ok(Number.isNaN(buf._record.byte), 'byte should be NaN');
    assert.ok(Number.isNaN(buf._record.count), 'count should be NaN');
  });
});
