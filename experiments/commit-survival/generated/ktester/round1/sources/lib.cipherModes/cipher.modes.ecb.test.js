const assert = require('assert');
const node_forge = require('node-forge');
const forge = node_forge; // alias for readability

/** Simple mock cipher -------------------------------------------------------
 * The ECB mode expects a cipher object with the following API:
 *   encrypt(inBlockArray, outBlockArray)
 *   decrypt(inBlockArray, outBlockArray)
 *
 * For testing we implement a deterministic “identity” cipher that simply
 * copies the input block to the output block. This allows us to verify that
 * the mode correctly forwards data to the cipher and writes the result to
 * the output buffer.
 * --------------------------------------------------------------------------*/
class IdentityCipher {
  constructor() {
    this.calls = []; // store copies of the input block for each call
  }
  encrypt(inBlock, outBlock) {
    // Record a shallow copy of the input block
    this.calls.push(inBlock.slice());
    for (let i = 0; i < inBlock.length; ++i) {
      outBlock[i] = inBlock[i];
    }
  }
  decrypt(inBlock, outBlock) {
    // Decryption is identical for the identity cipher
    this.encrypt(inBlock, outBlock);
  }
}

/** Mock buffer that mimics forge.util.ByteStringBuffer for padding tests. */
class MockBuffer {
  constructor(initialBytes = []) {
    // store bytes as a Node Buffer
    this.bytes = Buffer.from(initialBytes);
    this.readPos = 0; // emulate forge buffer read pointer
    this.calls = {
      fillWithByte: [],
      truncate: [],
    };
  }
  length() {
    return this.bytes.length - this.readPos;
  }
  getInt32() {
    // read 4 bytes, big‑endian like forge.util.createBuffer
    if (this.readPos + 4 > this.bytes.length) {
      const remaining = this.bytes.slice(this.readPos);
      this.readPos = this.bytes.length;
      let val = 0;
      for (let i = 0; i < remaining.length; ++i) {
        val = (val << 8) | remaining[i];
      }
      return val;
    }
    const val = this.bytes.readInt32BE(this.readPos);
    this.readPos += 4;
    return val;
  }
  putInt32(v) {
    const buf = Buffer.alloc(4);
    buf.writeInt32BE(v, 0);
    this.bytes = Buffer.concat([this.bytes, buf]);
  }
  putBytes(b) {
    const buf = Buffer.isBuffer(b) ? b : Buffer.from(b, 'binary');
    this.bytes = Buffer.concat([this.bytes, buf]);
  }
  at(idx) {
    return this.bytes[idx];
  }
  truncate(count) {
    this.calls.truncate.push(count);
    this.bytes = this.bytes.slice(0, this.bytes.length - count);
  }
  fillWithByte(pad, count) {
    this.calls.fillWithByte.push({ pad, count });
    const filler = Buffer.alloc(count, pad);
    this.bytes = Buffer.concat([this.bytes, filler]);
  }
  getBytes() {
    const out = this.bytes.slice(this.readPos);
    this.readPos = this.bytes.length;
    return out.toString('binary');
  }
}

describe('cipher.modes.ecb', function () {
  let ecbMode;
  let mockCipher;

  // ------------------------------------------------------------------------
  // Per‑test setup
  // ------------------------------------------------------------------------
  beforeEach(function () {
    // fresh mock cipher for each test to avoid call‑count bleed‑through
    mockCipher = new IdentityCipher();
    ecbMode = new forge.cipher.modes.ecb({
      cipher: mockCipher,
      blockSize: 16 // 16 bytes == 4 32‑bit integers
    });
  });

  // ------------------------------------------------------------------------
  // Per‑test teardown
  // ------------------------------------------------------------------------
  afterEach(function () {
    ecbMode = null;
    mockCipher = null;
  });

  // ------------------------------------------------------------------------
  // Tests
  // ------------------------------------------------------------------------

  it('should encrypt a full block using the underlying cipher', function () {
    const input = forge.util.createBuffer();
    input.putInt32(0x11223344);
    input.putInt32(0xAABBCCDD);
    input.putInt32(0x01020304);
    input.putInt32(0xFFEEDDCC);

    const output = forge.util.createBuffer();

    ecbMode.encrypt(input, output, true);

    const expected = Buffer.from([
      0x11, 0x22, 0x33, 0x44,
      0xAA, 0xBB, 0xCC, 0xDD,
      0x01, 0x02, 0x03, 0x04,
      0xFF, 0xEE, 0xDD, 0xCC
    ]);

    assert.strictEqual(output.length(), 16);
    assert.deepStrictEqual(Buffer.from(output.getBytes()), expected);
  });

  it('should decrypt a full block using the underlying cipher', function () {
    const encrypted = forge.util.createBuffer();
    encrypted.putInt32(0x11223344);
    encrypted.putInt32(0xAABBCCDD);
    encrypted.putInt32(0x01020304);
    encrypted.putInt32(0xFFEEDDCC);

    const decrypted = forge.util.createBuffer();

    ecbMode.decrypt(encrypted, decrypted, true);

    const expected = Buffer.from([
      0x11, 0x22, 0x33, 0x44,
      0xAA, 0xBB, 0xCC, 0xDD,
      0x01, 0x02, 0x03, 0x04,
      0xFF, 0xEE, 0xDD, 0xCC
    ]);

    assert.strictEqual(decrypted.length(), 16);
    assert.deepStrictEqual(Buffer.from(decrypted.getBytes()), expected);
  });

  it('should return true when input is smaller than a block and not finished', function () {
    const shortInput = forge.util.createBuffer();
    shortInput.putInt32(0xDEADBEEF); // only 4 bytes

    const output = forge.util.createBuffer();

    const result = ecbMode.encrypt(shortInput, output, false);
    assert.strictEqual(result, true);
    assert.strictEqual(output.length(), 0);
  });

  it('should pad data according to PKCS#7 when length < blockSize', function () {
    const data = forge.util.createBuffer();
    data.putBytes('1234567890'); // 10 bytes

    const padded = data.clone();
    const padResult = ecbMode.pad(padded, {});

    assert.strictEqual(padResult, true);
    const expectedPadByte = 0x06;
    const expectedLength = 16;
    assert.strictEqual(padded.length(), expectedLength);
    const lastByte = padded.at(padded.length() - 1);
    assert.strictEqual(lastByte, expectedPadByte);
    for (let i = 0; i < expectedPadByte; ++i) {
      assert.strictEqual(padded.at(padded.length() - 1 - i), expectedPadByte);
    }
  });

  it('should correctly unpad data that was padded with PKCS#7', function () {
    const data = forge.util.createBuffer();
    data.putBytes('ABCDEFGHIJ'); // 10 bytes

    ecbMode.pad(data, {});
    const paddedLength = data.length();

    const unpadResult = ecbMode.unpad(data, { overflow: 0 });
    assert.strictEqual(unpadResult, true);
    assert.strictEqual(data.length(), paddedLength - 6);
    assert.strictEqual(data.getBytes(), 'ABCDEFGHIJ');
  });

  it('should reject unpad when overflow option indicates excess bytes', function () {
    const data = forge.util.createBuffer();
    data.putBytes('1234567890'); // 10 bytes
    ecbMode.pad(data, {}); // pad to 16 bytes

    const result = ecbMode.unpad(data, { overflow: 2 });
    assert.strictEqual(result, false);
  });

  it('should encrypt multiple blocks correctly', function () {
    const input = forge.util.createBuffer();
    const ints = [
      0x11111111, 0x22222222, 0x33333333, 0x44444444,
      0x55555555, 0x66666666, 0x77777777, 0x88888888
    ];
    ints.forEach(i => input.putInt32(i));

    const output = forge.util.createBuffer();

    ecbMode.encrypt(input, output, false);
    ecbMode.encrypt(input, output, false);

    assert.strictEqual(output.length(), 32);
    assert.strictEqual(mockCipher.calls.length, 2);
    const expected = Buffer.alloc(32);
    ints.forEach((v, idx) => expected.writeInt32BE(v, idx * 4));
    assert.deepStrictEqual(Buffer.from(output.getBytes()), expected);
  });

  it('should decrypt multiple blocks correctly', function () {
    const input = forge.util.createBuffer();
    const ints = [
      0xDEADBEEF, 0xFEEDC0DE, 0x12345678, 0x9ABCDEF0,
      0x0BADF00D, 0xCAFEBABE, 0x0D15EA5E, 0xB16B00B5
    ];
    ints.forEach(i => input.putInt32(i));

    const output = forge.util.createBuffer();

    ecbMode.decrypt(input, output, false);
    ecbMode.decrypt(input, output, false);

    assert.strictEqual(output.length(), 32);
    assert.strictEqual(mockCipher.calls.length, 2);
    const expected = Buffer.alloc(32);
    ints.forEach((v, idx) => expected.writeInt32BE(v, idx * 4));
    assert.deepStrictEqual(Buffer.from(output.getBytes()), expected);
  });

  it('should encrypt a partial block when finish is true', function () {
    const input = forge.util.createBuffer();
    input.putInt32(0xA0A0A0A0);
    input.putInt32(0xB1B1B1B1);

    const output = forge.util.createBuffer();

    ecbMode.encrypt(input, output, true);

    assert.strictEqual(output.length(), 8);
    const expected = Buffer.alloc(8);
    expected.writeInt32BE(0xA0A0A0A0, 0);
    expected.writeInt32BE(0xB1B1B1B1, 4);
    assert.deepStrictEqual(Buffer.from(output.getBytes()), expected);
    assert.strictEqual(mockCipher.calls.length, 1);
  });

  it('should decrypt a partial block when finish is true', function () {
    const input = forge.util.createBuffer();
    input.putInt32(0x0B0C0D0E);
    input.putInt32(0x1A2B3C4D);

    const output = forge.util.createBuffer();

    ecbMode.decrypt(input, output, true);

    assert.strictEqual(output.length(), 8);
    const expected = Buffer.alloc(8);
    expected.writeInt32BE(0x0B0C0D0E, 0);
    expected.writeInt32BE(0x1A2B3C4D, 4);
    assert.deepStrictEqual(Buffer.from(output.getBytes()), expected);
    assert.strictEqual(mockCipher.calls.length, 1);
  });

  it('should pad an empty buffer with a full block of PKCS#7 padding', function () {
    const mock = new MockBuffer();
    const result = ecbMode.pad(mock, {});
    assert.strictEqual(result, true);
    assert.deepStrictEqual(mock.calls.fillWithByte[0], { pad: 16, count: 16 });
    assert.strictEqual(mock.length(), 16);
  });

  it('should unpad when the last padding byte is zero', function () {
    const mock = new MockBuffer();
    mock.bytes = Buffer.alloc(16, 0xAA);
    mock.bytes[15] = 0x00;
    const result = ecbMode.unpad(mock, { overflow: 0 });
    assert.strictEqual(result, true);
    assert.deepStrictEqual(mock.calls.truncate[0], 0);
    assert.strictEqual(mock.length(), 16);
  });

  it('should accept maximum allowed padding count (blockSize<<2)', function () {
    const mock = new MockBuffer();
    mock.bytes = Buffer.alloc(16, 0xAA);
    mock.bytes[15] = 0x40; // 64 decimal
    const result = ecbMode.unpad(mock, { overflow: 0 });
    assert.strictEqual(result, true);
    assert.deepStrictEqual(mock.calls.truncate[0], 64);
  });

  it('should work with a custom (non‑default) blockSize', function () {
    const customMode = new forge.cipher.modes.ecb({
      cipher: mockCipher,
      blockSize: 8
    });
    const input = forge.util.createBuffer();
    input.putInt32(0x01020304);
    input.putInt32(0x05060708); // total 8 bytes

    const output = forge.util.createBuffer();
    customMode.encrypt(input, output, false);

    assert.strictEqual(output.length(), 8);
    const expected = Buffer.alloc(8);
    expected.writeInt32BE(0x01020304, 0);
    expected.writeInt32BE(0x05060708, 4);
    assert.deepStrictEqual(Buffer.from(output.getBytes()), expected);
    assert.strictEqual(mockCipher.calls.length, 1);
  });

  it('should throw RangeError for a non‑numeric blockSize at construction', function () {
    assert.throws(() => {
      // eslint-disable-next-line no-new
      new forge.cipher.modes.ecb({ cipher: mockCipher, blockSize: 'invalid' });
    }, RangeError);
  });

  it('should throw TypeError when encrypt is called without a cipher', function () {
    const mode = new forge.cipher.modes.ecb({});
    const input = forge.util.createBuffer();
    input.putInt32(0);
    input.putInt32(0);
    input.putInt32(0);
    input.putInt32(0);
    const output = forge.util.createBuffer();
    assert.throws(() => {
      mode.encrypt(input, output, false);
    }, TypeError);
  });

  it('should throw TypeError when the supplied cipher lacks an encrypt method', function () {
    const badCipher = { decrypt: function () {} };
    const mode = new forge.cipher.modes.ecb({ cipher: badCipher });
    const input = forge.util.createBuffer();
    input.putInt32(0);
    input.putInt32(0);
    input.putInt32(0);
    input.putInt32(0);
    const output = forge.util.createBuffer();
    assert.throws(() => {
      mode.encrypt(input, output, false);
    }, TypeError);
  });

  it('should throw TypeError when decrypt is called without a cipher', function () {
    const mode = new forge.cipher.modes.ecb({});
    const input = forge.util.createBuffer();
    input.putInt32(0);
    input.putInt32(0);
    input.putInt32(0);
    input.putInt32(0);
    const output = forge.util.createBuffer();
    assert.throws(() => {
      mode.decrypt(input, output, false);
    }, TypeError);
  });

  it('should throw TypeError when the supplied cipher lacks a decrypt method', function () {
    const badCipher = { encrypt: function () {} };
    const mode = new forge.cipher.modes.ecb({ cipher: badCipher });
    const input = forge.util.createBuffer();
    input.putInt32(0);
    input.putInt32(0);
    input.putInt32(0);
    input.putInt32(0);
    const output = forge.util.createBuffer();
    assert.throws(() => {
      mode.decrypt(input, output, false);
    }, TypeError);
  });
});
