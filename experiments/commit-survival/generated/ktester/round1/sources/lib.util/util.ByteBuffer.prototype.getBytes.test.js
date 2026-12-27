const assert = require('assert');
const node_forge = require('node-forge');

// Helper to create a ByteBuffer with the given string data
function makeBuffer(str) {
  return new node_forge.util.ByteBuffer(str);
}

describe('util.ByteBuffer.prototype.getBytes', function () {
  let buf;

  before(function () {
    // No global setup needed
  });

  beforeEach(function () {
    // Fresh buffer for each test
    buf = new node_forge.util.ByteBuffer('abcd');
  });

  afterEach(function () {
    // Clear buffer if possible to avoid cross‑test contamination
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  after(function () {
    // No teardown needed
  });

  it('should return the requested number of bytes and advance the read pointer', function () {
    const out = buf.getBytes(2);
    assert.strictEqual(out, 'ab');
    assert.strictEqual(buf.length(), 2);
    const remaining = buf.getBytes();
    assert.strictEqual(remaining, 'cd');
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should not read beyond the available bytes when count exceeds length', function () {
    const out = buf.getBytes(10);
    assert.strictEqual(out, 'abcd');
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should return an empty string when count is zero and not modify the buffer', function () {
    const out = buf.getBytes(0);
    assert.strictEqual(out, '');
    assert.strictEqual(buf.length(), 4);
    const all = buf.getBytes();
    assert.strictEqual(all, 'abcd');
  });

  it('should return all remaining bytes when count is undefined and clear the buffer', function () {
    const out = buf.getBytes();
    assert.strictEqual(out, 'abcd');
    assert.strictEqual(buf.isEmpty(), true);
    assert.strictEqual(buf.getBytes(), '');
    assert.strictEqual(buf.getBytes(1), '');
  });

  it('should handle null as count the same as undefined (read all and clear)', function () {
    const out = buf.getBytes(null);
    assert.strictEqual(out, 'abcd');
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should correctly handle sequential partial reads', function () {
    let part1 = buf.getBytes(1);
    assert.strictEqual(part1, 'a');
    assert.strictEqual(buf.length(), 3);

    let part2 = buf.getBytes(2);
    assert.strictEqual(part2, 'bc');
    assert.strictEqual(buf.length(), 1);

    let part3 = buf.getBytes();
    assert.strictEqual(part3, 'd');
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('default (read all, no count) – returns whole buffer and clears it', function () {
    const cases = [
      { init: 'ABC', args: [], expected: 'ABC', description: 'Call getBytes() with no arguments' },
      { init: 'ABC', args: [null], expected: 'ABC', description: 'Call getBytes(null)' }
    ];

    cases.forEach(({ init, args, expected, description }) => {
      const b = makeBuffer(init);
      const out = b.getBytes.apply(b, args);
      assert.strictEqual(out, expected, description);
      assert.strictEqual(b.isEmpty(), true, `${description} – buffer should be empty`);
    });
  });

  it('count === 0 – returns empty string and leaves buffer untouched', function () {
    const b = makeBuffer('ABC');
    const out = b.getBytes(0);
    assert.strictEqual(out, '');
    assert.strictEqual(b.length(), 3);
    assert.strictEqual(b.getBytes(), 'ABC');
  });

  it('count less than available bytes – returns requested slice and advances read pointer', function () {
    const b = makeBuffer('ABCD');
    const out = b.getBytes(2);
    assert.strictEqual(out, 'AB');
    assert.strictEqual(b.length(), 2);
    assert.strictEqual(b.getBytes(), 'CD');
  });

  it('count greater than available bytes – clamps to actual length', function () {
    const b = makeBuffer('XYZ');
    const out = b.getBytes(10);
    assert.strictEqual(out, 'XYZ');
    assert.strictEqual(b.isEmpty(), true);
    assert.strictEqual(b.getBytes(), '');
  });

  it('subsequent call after full read with count – returns empty string and clears buffer', function () {
    const b = makeBuffer('XYZ');
    b.getBytes(10);
    const out = b.getBytes();
    assert.strictEqual(out, '');
    assert.strictEqual(b.isEmpty(), true);
  });

  it('undefined count (explicit) – treated same as no count', function () {
    const b = makeBuffer('12345');
    const out = b.getBytes(undefined);
    assert.strictEqual(out, '12345');
    assert.strictEqual(b.isEmpty(), true);
  });

  it('NaN count – falsy, falls through to read‑all branch', function () {
    const b = makeBuffer('abc');
    const out = b.getBytes(NaN);
    assert.strictEqual(out, 'abc');
    assert.strictEqual(b.isEmpty(), true);
  });

  it('non‑numeric count (string) – coerced via Math.min', function () {
    const b = makeBuffer('abcd');
    const out = b.getBytes('2');
    assert.strictEqual(out, 'ab');
    assert.strictEqual(b.length(), 2);
  });

  it('negative count – treated as zero, returns empty string and leaves buffer unchanged', function () {
    const b = makeBuffer('abcd');
    const out = b.getBytes(-2);
    // Negative count is not > 0, so getBytes returns empty string and does not move the pointer
    assert.strictEqual(out, '');
    // Buffer should remain untouched
    assert.strictEqual(b.length(), 4);
    // Subsequent full read returns the original data
    assert.strictEqual(b.getBytes(), 'abcd');
  });

  it('count equal to buffer length – returns whole buffer, pointer at end', function () {
    const b = makeBuffer('hello');
    const out = b.getBytes(5);
    assert.strictEqual(out, 'hello');
    assert.strictEqual(b.length(), 0);
    assert.strictEqual(b.getBytes(), '');
  });

  it('after partial read (default branch) – returns remaining bytes and clears buffer', function () {
    const b = makeBuffer('WXYZ');
    const part1 = b.getBytes(2);
    assert.strictEqual(part1, 'WX');
    const part2 = b.getBytes(null);
    assert.strictEqual(part2, 'YZ');
    assert.strictEqual(b.isEmpty(), true);
  });

  it('empty buffer scenarios – always return empty string and do not error', function () {
    const empty = makeBuffer('');
    assert.strictEqual(empty.getBytes(), '');
    assert.strictEqual(empty.getBytes(0), '');
    assert.strictEqual(empty.getBytes(10), '');
  });

  it('exception scenarios – propagate errors as specified', function () {
    // Symbol count
    const symBuf = makeBuffer('ABC');
    assert.throws(
      () => symBuf.getBytes(Symbol('test')),
      TypeError,
      'Cannot convert a Symbol value to a number'
    );

    // Object whose valueOf throws
    const badObj = {
      valueOf: () => { throw new Error('bad count'); }
    };
    const objBuf = makeBuffer('ABC');
    assert.throws(
      () => objBuf.getBytes(badObj),
      /bad count/
    );

    // Corrupted internal data (null)
    const corruptBuf = makeBuffer('ABC');
    corruptBuf.data = null; // manually corrupt
    assert.throws(
      () => corruptBuf.getBytes(1),
      TypeError,
      /this\.data\.slice is not a function/
    );

    // Plain object {} as count – coerces to NaN, treated as empty read; subsequent read works normally
    const objCountBuf = makeBuffer('ABC');
    const first = objCountBuf.getBytes({});
    assert.strictEqual(first, '', 'Object count should return empty string on first call');
    // Subsequent call without count should return the full remaining data
    const second = objCountBuf.getBytes();
    assert.strictEqual(second, 'ABC', 'Subsequent read should return the original data');
  });
});
