const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putBytes', function () {
  let buffer;

  // Runs once before the suite
  before(function () {
    // No global setup required
  });

  // Runs before each test case
  beforeEach(function () {
    // Create a fresh ByteBuffer for every test
    buffer = new node_forge.util.ByteBuffer();
  });

  // Runs after each test case
  afterEach(function () {
    // Ensure the buffer is cleared so that no state leaks between tests
    if (buffer && typeof buffer.clear === 'function') {
      buffer.clear();
    }
  });

  // Runs once after the suite
  after(function () {
    // No global teardown required
  });

  it('should append a simple string and return the buffer (chainable)', function () {
    const ret = buffer.putBytes('abc');
    // putBytes must return the same buffer instance
    assert.strictEqual(ret, buffer, 'putBytes should be chainable and return the buffer');
    // The internal data should now contain the three bytes
    assert.strictEqual(buffer.length(), 3, 'buffer length should be 3 after putting "abc"');
    // getBytes should return the exact string that was put
    assert.strictEqual(buffer.getBytes(), 'abc', 'getBytes should return the concatenated bytes');
  });

  it('should correctly concatenate multiple calls', function () {
    buffer.putBytes('a').putBytes('bc').putBytes('def');
    assert.strictEqual(buffer.length(), 6, 'buffer length should be 6 after three puts');
    assert.strictEqual(buffer.getBytes(), 'abcdef', 'bytes should be concatenated in order');
  });

  it('should handle empty string without altering the buffer', function () {
    const initialLength = buffer.length();
    buffer.putBytes('');
    assert.strictEqual(buffer.length(), initialLength, 'length should remain unchanged after empty put');
    assert.strictEqual(buffer.getBytes(), '', 'getBytes should still return empty string');
  });

  it('should correctly handle large input that triggers internal optimization', function () {
    // Create a string longer than the internal _MAX_CONSTRUCTED_STRING_LENGTH (4096)
    const chunk = '1234567890abcdef'; // 16 bytes
    const repeatCount = Math.ceil(5000 / chunk.length); // ensure > 5000 bytes total
    const largeString = chunk.repeat(repeatCount).slice(0, 5000); // exactly 5000 bytes

    // Put the large string in one call
    buffer.putBytes(largeString);

    // Verify length and content
    assert.strictEqual(buffer.length(), largeString.length, 'buffer length should match large input size');
    assert.strictEqual(buffer.getBytes(), largeString, 'buffer content should match the large input');

    // Now put another small chunk and ensure chaining still works after optimization
    const ret = buffer.putBytes('XYZ');
    assert.strictEqual(ret, buffer, 'putBytes should still be chainable after large input');
    assert.strictEqual(buffer.length(), largeString.length + 3, 'length should include the additional bytes');
    assert.strictEqual(buffer.getBytes(), largeString + 'XYZ', 'final content should include all data');
  });

    it('basic concatenation & chaining – multiple calls', function () {
        const ret1 = buffer.putBytes('ABC');
        assert.strictEqual(ret1, buffer, 'should be chainable');
        assert.strictEqual(buffer._constructedStringLength, 3);
        assert.strictEqual(buffer.length(), 3);
        assert.strictEqual(buffer.getBytes(), 'ABC');
    
        const ret2 = buffer.putBytes('DEF');
        assert.strictEqual(ret2, buffer, 'should remain chainable');
        assert.strictEqual(buffer._constructedStringLength, 6);
        assert.strictEqual(buffer.length(), 6);
        assert.strictEqual(buffer.getBytes(), 'ABCDEF');
    
        const ret3 = buffer.putBytes('');
        assert.strictEqual(ret3, buffer, 'empty string returns same buffer');
        assert.strictEqual(buffer._constructedStringLength, 6);
        assert.strictEqual(buffer.length(), 6);
        assert.strictEqual(buffer.getBytes(), 'ABCDEF');
    
        const ret4 = buffer.putBytes(123); // number coerced to "123"
        assert.strictEqual(ret4, buffer, 'number coerced to string');
        assert.strictEqual(buffer._constructedStringLength, 9);
        assert.strictEqual(buffer.length(), 9);
        assert.strictEqual(buffer.getBytes(), 'ABCDEF123');
      });

    it('_optimizeConstructedString does NOT trigger for 4000 bytes', function () {
        const str = 'x'.repeat(4000);
        const ret = buffer.putBytes(str);
        assert.strictEqual(ret, buffer);
        assert.strictEqual(buffer.length(), 4000);
        assert.strictEqual(buffer._constructedStringLength, 4000);
      });

    it('_optimizeConstructedString triggers for >4096 bytes', function () {
        const str = 'y'.repeat(5000);
        const ret = buffer.putBytes(str);
        assert.strictEqual(ret, buffer);
        assert.strictEqual(buffer.length(), 5000);
        // after optimization the counter is reset to 0
        assert.strictEqual(buffer._constructedStringLength, 0);
      });

    it('multiple puts with a single optimization trigger', function () {
        // first 3000 bytes – no optimization yet
        buffer.putBytes('z'.repeat(3000));
        assert.strictEqual(buffer._constructedStringLength, 3000);
    
        // second 3000 bytes – total > 4096, triggers once
        buffer.putBytes('z'.repeat(3000));
        assert.strictEqual(buffer._constructedStringLength, 0); // reset after trigger
    
        // third 3000 bytes – counter should be 3000 again
        buffer.putBytes('z'.repeat(3000));
        assert.strictEqual(buffer._constructedStringLength, 3000);
    
        assert.strictEqual(buffer.length(), 9000);
      });

    it('non‑string values are coerced to strings', function () {
        const cases = [
          {value: null, expected: 'null', len: 4},
          {value: undefined, expected: 'undefined', len: 9},
          {value: true, expected: 'true', len: 4},
          {value: {}, expected: '[object Object]', len: 15},
          {value: 42, expected: '42', len: 2}
        ];
    
        cases.forEach(c => {
          const b = new node_forge.util.ByteBuffer();
          const ret = b.putBytes(c.value);
          assert.strictEqual(ret, b);
          assert.strictEqual(b.getBytes(), c.expected);
          assert.strictEqual(b._constructedStringLength, c.len);
        });
      });

    it('preserves Unicode characters and null bytes', function () {
        const unicodeStr = '©😀\u0000A'; // ©, emoji (surrogate pair), NUL, 'A'
        const ret = buffer.putBytes(unicodeStr);
        assert.strictEqual(ret, buffer);
        assert.strictEqual(buffer.getBytes(), unicodeStr);
        // length is number of UTF‑16 code units (5)
        assert.strictEqual(buffer._constructedStringLength, 5);
      });

    it('exact threshold of 4096 bytes does not trigger optimization', function () {
        const str = 'b'.repeat(4096);
        const ret = buffer.putBytes(str);
        assert.strictEqual(ret, buffer);
        assert.strictEqual(buffer.length(), 4096);
        assert.strictEqual(buffer._constructedStringLength, 4096);
      });

    it('multiple optimization triggers with correct final counter', function () {
        // 3000 + 3000 triggers once, counter reset, then +3000 leaves counter 3000
        buffer.putBytes('c'.repeat(3000));
        assert.strictEqual(buffer._constructedStringLength, 3000);
        buffer.putBytes('d'.repeat(3000));
        assert.strictEqual(buffer._constructedStringLength, 0); // after trigger
        buffer.putBytes('e'.repeat(3000));
        assert.strictEqual(buffer._constructedStringLength, 3000);
        assert.strictEqual(buffer.length(), 9000);
      });

    it('each putBytes call returns the same buffer instance (chainable)', function () {
        const ret1 = buffer.putBytes('X');
        assert.strictEqual(ret1, buffer);
        const ret2 = buffer.putBytes('Y');
        assert.strictEqual(ret2, buffer);
        assert.strictEqual(buffer.getBytes(), 'XY');
        assert.strictEqual(buffer._constructedStringLength, 2);
      });

    it('data persists after moving the read pointer and further puts', function () {
        buffer.putBytes('hello');
        // read two bytes via getByte
        const b1 = buffer.getByte();
        const b2 = buffer.getByte();
        assert.strictEqual(b1, 'h'.charCodeAt(0));
        assert.strictEqual(b2, 'e'.charCodeAt(0));
        assert.strictEqual(buffer.read, 2);
    
        // now put more data
        buffer.putBytes('world');
        // internal data should be concatenated
        assert.strictEqual(buffer.data, 'helloworld');
    
        // get next three bytes (should be "llo")
        const three = buffer.getBytes(3);
        assert.strictEqual(three, 'llo');
      });

    it('throws TypeError when a Symbol is passed', function () {
        assert.throws(() => {
          buffer.putBytes(Symbol('test'));
        }, TypeError);
      });

    it('propagates errors thrown from an object\'s toString', function () {
        const obj = {
          toString() {
            throw new Error('toString failure');
          }
        };
        assert.throws(() => {
          buffer.putBytes(obj);
        }, /toString failure/);
      });

    it('propagates errors from a length getter used in optimization', function () {
        const faulty = {
          get length() {
            throw new Error('length getter failure');
          },
          toString() {
            return 'oops';
          }
        };
        assert.throws(() => {
          buffer.putBytes(faulty);
        }, /length getter failure/);
      });

    it('propagates errors from a Proxy that throws on property access', function () {
        const proxy = new Proxy({}, {
          get() {
            throw new Error('proxy get failure');
          }
        });
        assert.throws(() => {
          buffer.putBytes(proxy);
        }, /proxy get failure/);
      });

    it('throws TypeError when a BigInt is passed', function () {
        // Node throws a TypeError with this message when trying to concatenate a string with a BigInt
        assert.throws(() => {
          buffer.putBytes(10n);
        }, TypeError);
      });
});
