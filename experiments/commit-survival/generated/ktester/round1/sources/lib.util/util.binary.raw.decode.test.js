const assert = require('assert');
const node_forge = require('node-forge');

describe('util.binary.raw.decode', function () {
  // No special setup/teardown needed for these pure‑function tests
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  it('should decode a binary string into a Uint8Array', function () {
    const str = String.fromCharCode(0, 1, 255); // binary string: 0x00 0x01 0xFF
    const result = node_forge.util.binary.raw.decode(str);
    assert.ok(result instanceof Uint8Array, 'Result should be a Uint8Array');
    assert.deepStrictEqual(Array.from(result), [0, 1, 255]);
  });

  it('should return a Uint8Array when no output buffer is supplied', function () {
    const str = String.fromCharCode(10, 20, 30, 40);
    const result = node_forge.util.binary.raw.decode(str);
    assert.strictEqual(result.length, 4);
    assert.deepStrictEqual(Array.from(result), [10, 20, 30, 40]);
  });

  it('should write into a provided Uint8Array and return the byte count', function () {
    const str = String.fromCharCode(5, 6, 7);
    const out = new Uint8Array(5); // larger than needed
    const written = node_forge.util.binary.raw.decode(str, out);
    assert.strictEqual(written, 3, 'Should report 3 bytes written');
    assert.deepStrictEqual(Array.from(out.slice(0, 3)), [5, 6, 7]);
    // remaining bytes should stay at the default value (0)
    assert.deepStrictEqual(Array.from(out.slice(3)), [0, 0]);
  });

  it('should respect the offset when writing into an existing Uint8Array', function () {
    const str = String.fromCharCode(100, 101, 102);
    const out = new Uint8Array(6); // pre‑filled with zeros
    const offset = 2;
    const written = node_forge.util.binary.raw.decode(str, out, offset);
    assert.strictEqual(written, 3, 'Should report 3 bytes written');

    // Bytes before offset stay unchanged (still zero)
    assert.strictEqual(out[0], 0, 'Byte at index 0 should remain 0');
    assert.strictEqual(out[1], 0, 'Byte at index 1 should remain 0');

    // Bytes after offset contain the decoded data
    assert.deepStrictEqual(Array.from(out.slice(offset, offset + 3)), [100, 101, 102]);

    // Bytes after the written region stay unchanged
    // Only one byte remains after index 5 in a 6‑element array
    assert.deepStrictEqual(Array.from(out.slice(offset + 3)), [0]);
  });

  it('should handle an empty string by returning an empty Uint8Array', function () {
    const result = node_forge.util.binary.raw.decode('');
    assert.ok(result instanceof Uint8Array);
    assert.strictEqual(result.length, 0);
  });
});
