const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putByte', function () {
  /** The buffer instance used in each test */
  let buf;

  // Runs once before the whole suite
  before(function () {
    // No global setup required for this suite
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh ByteBuffer for every test case
    buf = new node_forge.util.ByteBuffer();
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly clear the buffer to ensure no leftover state leaks
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  // Runs once after the whole suite
  after(function () {
    // No teardown needed
  });

  it('should append a single byte and return the same buffer (chainable)', function () {
    const ret = buf.putByte(0x41); // 0x41 = 'A'
    // The method should be chainable (return the same instance)
    assert.strictEqual(ret, buf, 'putByte should return the buffer itself');

    // Verify the internal data contains the correct byte
    const byte = buf.getByte();
    assert.strictEqual(byte, 0x41, 'The stored byte should be 0x41 (65)');
  });

  it('should correctly handle multiple sequential putByte calls', function () {
    // Append three bytes: 'A', 'B', 'C'
    buf.putByte(0x41).putByte(0x42).putByte(0x43);

    // Verify length is 3
    assert.strictEqual(buf.length(), 3, 'Buffer length should be 3 after three puts');

    // Read back the bytes in order
    const a = buf.getByte();
    const b = buf.getByte();
    const c = buf.getByte();

    assert.strictEqual(a, 0x41, 'First byte should be 0x41 (A)');
    assert.strictEqual(b, 0x42, 'Second byte should be 0x42 (B)');
    assert.strictEqual(c, 0x43, 'Third byte should be 0x43 (C)');
  });

  it('should store the byte as a binary‑encoded character', function () {
    // putByte with value 0x00 (null byte)
    buf.putByte(0x00);
    // The underlying binary string should have length 1 and charCode 0
    const raw = buf.bytes(); // returns binary string without moving the read pointer
    assert.strictEqual(raw.length, 1, 'Binary string length should be 1');
    assert.strictEqual(raw.charCodeAt(0), 0x00, 'Stored byte should be 0x00');
  });

  it('should correctly handle values larger than 0xFF by truncating to lower 8 bits', function () {
    // 0x1FF = 511 -> lower 8 bits = 0xFF
    buf.putByte(0x1FF);
    const stored = buf.getByte();
    assert.strictEqual(stored, 0xFF, 'Value should be truncated to 0xFF');
  });

  it('chaining: two sequential puts', function () {
    const ret = buf.putByte(1).putByte(2);
    assert.strictEqual(ret, buf, 'chainable return value');
    assert.strictEqual(buf.length(), 2, 'buffer length after two puts');
    const raw = buf.bytes(); // does not advance read pointer
    assert.strictEqual(raw.length, 2, 'bytes() length');
    assert.strictEqual(raw.charCodeAt(0), 1, 'first byte = 0x01');
    assert.strictEqual(raw.charCodeAt(1), 2, 'second byte = 0x02');
  });

  it('non‑integer: string "a" coerces to 0', function () {
    buf.putByte('a'); // String.fromCharCode(NaN) -> '\\u0000'
    const byte = buf.getByte();
    assert.strictEqual(byte, 0, 'non‑numeric string should store 0');
  });

  it('append after Uint8Array construction', function () {
    const arr = new Uint8Array([0x0A, 0x14]); // 10, 20
    const pre = node_forge.util.createBuffer(arr);
    // pre already contains two bytes
    pre.putByte(0x1E); // 30
    assert.strictEqual(pre.length(), 3, 'length after appending');
    const raw = pre.bytes(); // binary string, read pointer unchanged
    assert.strictEqual(raw.charCodeAt(0), 0x0A, 'first byte = 0x0A');
    assert.strictEqual(raw.charCodeAt(1), 0x14, 'second byte = 0x14');
    assert.strictEqual(raw.charCodeAt(2), 0x1E, 'third byte = 0x1E');
  });

  it('invalid this context throws TypeError', function () {
    const plain = {}; // not a ByteStringBuffer
    assert.throws(() => {
      node_forge.util.ByteBuffer.prototype.putByte.call(plain, 10);
    }, /this\.putBytes is not a function/);
  });

  it('Symbol argument throws TypeError', function () {
    const sym = Symbol('s');
    assert.throws(() => {
      buf.putByte(sym);
    }, /Cannot convert a Symbol value to a number/);
  });

  it('BigInt argument throws TypeError', function () {
    const big = 10n;
    assert.throws(() => {
      buf.putByte(big);
    }, /Cannot convert a BigInt value to a number/);
  });

  it('argument whose valueOf throws propagates error', function () {
    const obj = {
      toString() { return 1; },
      valueOf() { throw new Error('valueOf error'); }
    };
    assert.throws(() => {
      buf.putByte(obj);
    }, /valueOf error/);
  });
});
