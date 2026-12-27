const assert = require('assert');
const node_forge = require('node-forge');
const util = node_forge.util;

describe('util.ByteBuffer.prototype.isEmpty', function () {
  // the buffer instance used in each test
  let buffer;

  // runs once before all tests
  before(function () {
    // No global setup required for node-forge
  });

  // runs before each individual test
  beforeEach(function () {
    // create a fresh empty ByteBuffer for every test case
    // util.ByteBuffer is an alias for util.ByteStringBuffer
    buffer = new util.ByteBuffer();
  });

  // runs after each individual test
  afterEach(function () {
    // clean up reference
    buffer = null;
  });

  // runs once after all tests have finished
  after(function () {
    // No global teardown required
  });

  it('should report true for a newly created empty buffer', function () {
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should report false after a byte is added', function () {
    buffer.putByte(0x41); // add 'A'
    assert.strictEqual(buffer.isEmpty(), false);
  });

  it('should report false after multiple bytes are added via putBytes', function () {
    buffer.putBytes('hello');
    assert.strictEqual(buffer.isEmpty(), false);
  });

  it('should report true after the buffer is cleared', function () {
    buffer.putBytes('data');
    buffer.clear();
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should report true after reading all bytes (buffer becomes empty)', function () {
    buffer.putBytes('abc');
    // read all bytes using getBytes without argument (consumes all)
    buffer.getBytes();
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should remain empty after multiple clear operations', function () {
    buffer.clear();
    buffer.clear(); // second clear should be safe
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should correctly handle the read pointer without affecting emptiness', function () {
    buffer.putBytes('xyz');
    // read a single byte, buffer still has remaining bytes
    buffer.getByte();
    assert.strictEqual(buffer.isEmpty(), false);
    // read remaining bytes
    buffer.getBytes();
    assert.strictEqual(buffer.isEmpty(), true);
  });
});
