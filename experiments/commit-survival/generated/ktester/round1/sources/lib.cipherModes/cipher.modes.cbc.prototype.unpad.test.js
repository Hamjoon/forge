const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.cbc.prototype.unpad', function () {
  let mode;      // CBC mode instance
  let output;    // forge buffer that will be passed to unpad
  const blockSize = 16;

  // a minimal dummy cipher (encrypt/decrypt never called by unpad)
  const dummyCipher = {
    encrypt: function () {},
    decrypt: function () {}
  };

  beforeEach(function () {
    // create a fresh CBC mode object for each test
    mode = new node_forge.cipher.modes.cbc({
      cipher: dummyCipher,
      blockSize: blockSize
    });
    // output buffer will be created per‑test
    output = node_forge.util.createBuffer();
  });

  afterEach(function () {
    // clear references
    mode = null;
    output = null;
  });

  it('should correctly remove valid PKCS#7 padding', function () {
    // construct a buffer of 16 bytes where the last 4 bytes are padding = 0x04
    const data = Buffer.alloc(blockSize - 4, 0xAA); // 12 bytes of dummy data
    const paddingByte = 0x04;
    const padded = Buffer.concat([
      data,
      Buffer.alloc(paddingByte, paddingByte) // 4 bytes of 0x04
    ]);
    // put raw binary string into the forge buffer
    output.putBytes(padded.toString('binary'));

    const result = mode.unpad(output, { overflow: 0 });
    assert.strictEqual(result, true, 'unpad should return true for valid padding');
    assert.strictEqual(
      output.length(),
      blockSize - paddingByte,
      'output length should be reduced by the padding size'
    );
    // ensure the remaining bytes are the original data
    assert.deepStrictEqual(
      Buffer.from(output.getBytes(), 'binary'),
      data,
      'output content should match original data without padding'
    );
  });

  it('should return false when overflow option is greater than zero', function () {
    // any data, padding does not matter because overflow triggers failure
    output.putBytes('abcd');
    const result = mode.unpad(output, { overflow: 1 });
    assert.strictEqual(result, false, 'unpad should fail when overflow > 0');
    // buffer must stay untouched
    assert.strictEqual(output.length(), 4);
  });

  it('should return false when padding count exceeds allowed maximum', function () {
    // blockSize << 2 = 64, so use a padding count of 65 (0x41)
    const invalidPad = 0x41;
    const data = Buffer.alloc(blockSize, 0x00);
    data[data.length - 1] = invalidPad;
    output.putBytes(data.toString('binary'));

    const result = mode.unpad(output, { overflow: 0 });
    assert.strictEqual(result, false, 'unpad should fail for excessive padding count');
    // buffer must stay untouched
    assert.strictEqual(output.length(), blockSize);
  });

  it('should succeed and leave buffer unchanged when padding count is zero', function () {
    // create a buffer with a zero padding byte (non‑standard but allowed by code)
    const data = Buffer.alloc(blockSize, 0xFF);
    data[data.length - 1] = 0x00;
    output.putBytes(data.toString('binary'));

    const result = mode.unpad(output, { overflow: 0 });
    assert.strictEqual(result, true, 'unpad should return true for zero padding count');
    // zero padding means truncate(0) – length stays the same
    assert.strictEqual(output.length(), blockSize);
    assert.deepStrictEqual(
      Buffer.from(output.getBytes(), 'binary'),
      data,
      'output content should remain unchanged when padding count is zero'
    );
  });
});
