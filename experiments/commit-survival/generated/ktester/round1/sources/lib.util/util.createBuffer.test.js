const assert = require('assert');
const node_forge = require('node-forge');
const util = node_forge.util;

function binStrToBuffer(binStr) {
  return Buffer.from(binStr, 'binary');
}
function utf8ToBinStr(str) {
  return Buffer.from(str, 'utf8').toString('binary');
}

describe('util.createBuffer', function () {
  // -------------------------------------------------------------------------
  // Lifecycle hooks – kept for symmetry with the template; no special setup
  // is required for these tests.
  // -------------------------------------------------------------------------
  before(function () {
    // runs once before the suite
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after the suite
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------

  it('should create a raw buffer when no encoding is supplied', function () {
    const rawString = 'ABC\x00\xFF';
    const buf = util.createBuffer(rawString); // default encoding = 'raw'
    // getBytes returns the underlying binary string unchanged
    assert.strictEqual(buf.getBytes(), rawString);
    // the buffer should be an instance of ByteStringBuffer (the default ByteBuffer)
    assert.ok(buf instanceof util.ByteStringBuffer);
  });

  it('should encode a UTF‑8 string when encoding is "utf8"', function () {
    const str = 'éß𐍈'; // contains multi‑byte UTF‑8 characters
    const buf = util.createBuffer(str, 'utf8');

    // Expected bytes using Node's Buffer for reliable UTF‑8 encoding
    const expected = Buffer.from(str, 'utf8');
    const actual = Buffer.from(buf.getBytes(), 'binary');

    assert.deepStrictEqual(actual, expected);
  });

  it('should copy an existing ByteStringBuffer without sharing state', function () {
    const original = util.createBuffer('copy‑me');
    // advance the read pointer to ensure the copy preserves the current state
    original.getByte(); // read one byte, read pointer becomes 1

    const copy = util.createBuffer(original);

    // The copy must be a distinct object
    assert.notStrictEqual(copy, original);
    // Both buffers should be instances of ByteStringBuffer
    assert.ok(copy instanceof util.ByteStringBuffer);
    assert.ok(original instanceof util.ByteStringBuffer);
    // The internal data should be identical
    assert.strictEqual(copy.getBytes(), original.getBytes());
    // The read pointer should be duplicated (both are 1 after the getByte call)
    assert.strictEqual(copy.read, original.read);
  });

  it('createBuffer always returns an instance of the configured ByteBuffer (ByteStringBuffer).', function () {
    const buf = util.createBuffer('abc');
    assert.ok(buf instanceof util.ByteStringBuffer);
  });

  it('When encoding is \'utf8\' the function calls util.encodeUtf8 which throws a TypeError for Symbol input.', function () {
    assert.throws(() => {
      util.createBuffer(Symbol('test'), 'utf8');
    }, TypeError);
  });

  it('If the input object throws during string conversion, the error is propagated.', function () {
    const proxy = new Proxy({}, {
      get() {
        throw new Error('proxy failure');
      }
    });
    assert.throws(() => {
      util.createBuffer(proxy, 'utf8');
    }, err => err instanceof Error && err.message === 'proxy failure');
  });
});
