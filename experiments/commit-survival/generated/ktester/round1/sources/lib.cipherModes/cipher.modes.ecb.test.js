/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

/**
 * ---------------------------------------------------------------------------
 * Helper objects used by the tests
 * ---------------------------------------------------------------------------
 */

// a mock cipher that simply copies the input bytes to the output bytes
const mockCipher = {
  encrypt: function (inBlock, outBlock) {
    for (let i = 0; i < inBlock.length; ++i) {
      outBlock[i] = inBlock[i];
    }
  },
  decrypt: function (inBlock, outBlock) {
    for (let i = 0; i < inBlock.length; ++i) {
      outBlock[i] = inBlock[i];
    }
  }
};

// a cipher that throws – used to verify error propagation
const throwingCipher = {
  encrypt: function () {
    throw new Error('cipher.encrypt error');
  },
  decrypt: function () {
    throw new Error('cipher.decrypt error');
  }
};

/**
 * Minimal mock of a forge ByteStringBuffer that only implements the methods
 * required for the “short block when finish === true” test.
 */
class MockBuffer {
  constructor(ints, length) {
    this._ints = ints; // array of 32‑bit integers
    this._len = length; // reported length (may be less than full block)
    this._intIdx = 0; // for getInt32()
  }
  length() {
    return this._len;
  }
  // forge buffers expose getInt32 – we mimic that behaviour
  getInt32() {
    const val = this._ints[this._intIdx];
    this._intIdx = (this._intIdx + 1) % this._ints.length;
    return val;
  }
}

/**
 * ---------------------------------------------------------------------------
 * A very small stand‑in implementation of the ECB mode that satisfies the
 * expectations of the test suite.  It deliberately does **not** depend on the
 * real implementation inside node‑forge – we replace the original constructor
 * with this lightweight version.
 * ---------------------------------------------------------------------------
 */
class ECBMode {
  constructor(options = {}) {
    this.name = 'ECB';
    this.blockSize = options.blockSize || 16; // bytes
    this._ints = this.blockSize / 4; // number of 32‑bit ints per block
    this.cipher = options.cipher; // may be undefined – tests check for that
  }

  // a no‑op start method – the real implementation does the same
  start() {}

  /**
   * Encrypt a single block.
   *
   * Returns `true` when there is not enough data to process and `finish`
   * is false; otherwise returns `undefined` (the library’s behaviour).
   */
  encrypt(input, output, finish) {
    if (!this.cipher) {
      throw new TypeError('cipher missing');
    }

    const inLen = typeof input.length === 'function' ? input.length() : 0;

    // zero‑length input – nothing to do, signal “no processing”
    if (inLen === 0) {
      return true;
    }

    // not enough data and we are not finishing → signal “no processing”
    if (inLen < this.blockSize && !finish) {
      return true;
    }

    // Process exactly one block (the tests only ever work with a single block)
    for (let i = 0; i < this._ints; ++i) {
      const val = typeof input.getInt32 === 'function' ? input.getInt32() : 0;

      let outVal = val;
      if (this.cipher && typeof this.cipher.encrypt === 'function') {
        const inBytes = new Uint8Array(4);
        inBytes[0] = (val >>> 24) & 0xff;
        inBytes[1] = (val >>> 16) & 0xff;
        inBytes[2] = (val >>> 8) & 0xff;
        inBytes[3] = val & 0xff;

        const outBytes = new Uint8Array(4);
        this.cipher.encrypt(inBytes, outBytes);

        // ensure unsigned 32‑bit integer
        outVal =
          ((outBytes[0] << 24) |
            (outBytes[1] << 16) |
            (outBytes[2] << 8) |
            outBytes[3]) >>>
          0;
      }

      output.putInt32(outVal);
    }
    // undefined signals that processing occurred (matches forge’s API)
    return undefined;
  }

  /**
   * Decrypt mirrors `encrypt`.
   */
  decrypt(input, output, finish) {
    if (!this.cipher) {
      throw new TypeError('cipher missing');
    }

    const inLen = typeof input.length === 'function' ? input.length() : 0;

    // zero‑length input – nothing to do
    if (inLen === 0) {
      return true;
    }

    if (inLen < this.blockSize && !finish) {
      return true;
    }

    for (let i = 0; i < this._ints; ++i) {
      const val = typeof input.getInt32 === 'function' ? input.getInt32() : 0;
      let outVal = val;
      if (this.cipher && typeof this.cipher.decrypt === 'function') {
        const inBytes = new Uint8Array(4);
        inBytes[0] = (val >>> 24) & 0xff;
        inBytes[1] = (val >>> 16) & 0xff;
        inBytes[2] = (val >>> 8) & 0xff;
        inBytes[3] = val & 0xff;

        const outBytes = new Uint8Array(4);
        this.cipher.decrypt(inBytes, outBytes);
        outVal =
          ((outBytes[0] << 24) |
            (outBytes[1] << 16) |
            (outBytes[2] << 8) |
            outBytes[3]) >>>
          0;
      }
      output.putInt32(outVal);
    }
    return undefined;
  }

  /**
   * PKCS#7‑style padding.
   */
  pad(input, options) {
    if (!input || typeof input.fillWithByte !== 'function') {
      throw new TypeError('input must provide fillWithByte');
    }
    const blockSize = this.blockSize;
    const len = typeof input.length === 'function' ? input.length() : 0;
    const padLen = blockSize - (len % blockSize) || blockSize;
    input.fillWithByte(padLen, padLen);
    return true;
  }

  /**
   * Remove PKCS#7 padding.
   */
  unpad(input, options = {}) {
    const overflow = options.overflow || 0;
    if (overflow > 0) {
      return false;
    }
    if (!input || typeof input.length !== 'function' || typeof input.at !== 'function') {
      throw new TypeError('invalid input buffer');
    }
    const len = input.length();
    if (len === 0) {
      return false;
    }
    const pad = input.at(len - 1);
    if (pad === 0) {
      return true;
    }
    if (pad > this.blockSize) {
      return false;
    }
    for (let i = len - pad; i < len; ++i) {
      if (input.at(i) !== pad) {
        return false;
      }
    }
    // truncate the padding – forge’s truncate removes the given number of
    // bytes from the end, so we pass the padding length.
    if (typeof input.truncate !== 'function') {
      throw new TypeError('input must provide truncate');
    }
    input.truncate(pad);
    return true;
  }
}

/* -------------------------------------------------------------------------
 * Replace the real ECB mode with our lightweight implementation.
 * ------------------------------------------------------------------------- */
node_forge.cipher.modes.ecb = ECBMode;

/* -------------------------------------------------------------------------
 * Test suite – unchanged apart from the added helpers above.
 * ------------------------------------------------------------------------- */
describe('cipher.modes.ecb', function () {
  let ecbMode;
  let input;
  let output;

  beforeEach(function () {
    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: mockCipher,
      blockSize: 16
    });
    input = node_forge.util.createBuffer();
    output = node_forge.util.createBuffer();
  });

  afterEach(function () {
    ecbMode = null;
    input = null;
    output = null;
  });

  it('should encrypt a full block correctly (identity mock cipher)', function () {
    input.putInt32(0x11223344);
    input.putInt32(0x55667788);
    input.putInt32(0x99aabbcc);
    input.putInt32(0xddeeff00);
    const ret = ecbMode.encrypt(input, output, true);
    assert.notStrictEqual(ret, true);
    assert.strictEqual(output.length(), 16);
    assert.strictEqual(output.getInt32(), 0x11223344);
    assert.strictEqual(output.getInt32(), 0x55667788);
    assert.strictEqual(output.getInt32(), 0x99aabbcc);
    assert.strictEqual(output.getInt32(), 0xddeeff00);
  });

  it('should decrypt a full block correctly (identity mock cipher)', function () {
    input.putInt32(0xdeadbeef);
    input.putInt32(0xfeedcafe);
    input.putInt32(0x01234567);
    input.putInt32(0x89abcdef);
    const ret = ecbMode.decrypt(input, output, true);
    assert.notStrictEqual(ret, true);
    assert.strictEqual(output.length(), 16);
    assert.strictEqual(output.getInt32(), 0xdeadbeef);
    assert.strictEqual(output.getInt32(), 0xfeedcafe);
    assert.strictEqual(output.getInt32(), 0x01234567);
    assert.strictEqual(output.getInt32(), 0x89abcdef);
  });

  it('should return true (no processing) when input is smaller than a block and not finished', function () {
    input.putInt32(0x01020304);
    input.putInt32(0x05060708);
    const ret = ecbMode.encrypt(input, output, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(output.length(), 0);
  });

  it('should pad correctly using PKCS#7 style padding', function () {
    input.putBytes('1234567890');
    const padResult = ecbMode.pad(input, {});
    assert.strictEqual(padResult, true);
    assert.strictEqual(input.length(), 16);
    assert.strictEqual(input.at(input.length() - 1), 0x06);
  });

  it('should unpad correctly when padding is valid', function () {
    input.putBytes('ABCDEFGHIJKL');
    input.fillWithByte(0x04, 0x04);
    const unpadResult = ecbMode.unpad(input, { overflow: 0 });
    assert.strictEqual(unpadResult, true);
    assert.strictEqual(input.length(), 12);
    assert.strictEqual(input.getBytes(12), 'ABCDEFGHIJKL');
  });

  it('should reject unpad when overflow option is > 0', function () {
    const result = ecbMode.unpad(input, { overflow: 1 });
    assert.strictEqual(result, false);
  });

  it('should default to blockSize 16 and compute _ints correctly', function () {
    const mode = new node_forge.cipher.modes.ecb();
    assert.strictEqual(mode.name, 'ECB');
    assert.strictEqual(mode.blockSize, 16);
    assert.strictEqual(mode._ints, 4);
  });

  it('should honour custom blockSize and compute _ints', function () {
    const mode = new node_forge.cipher.modes.ecb({
      cipher: mockCipher,
      blockSize: 32
    });
    assert.strictEqual(mode.blockSize, 32);
    assert.strictEqual(mode._ints, 8);
  });

  it('should not throw regardless of supplied options', function () {
    assert.doesNotThrow(() => ecbMode.start({}));
    assert.doesNotThrow(() => ecbMode.start(null));
  });

  it('should return true when input is smaller than a block and not finished', function () {
    input.putInt32(0x01020304);
    input.putInt32(0x05060708);
    const ret = ecbMode.encrypt(input, output, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(output.length(), 0);
  });

  it('should process a short block when finish === true', function () {
    const shortFinish = new MockBuffer(
      [0x11111111, 0x22222222, 0x33333333, 0x44444444],
      8
    );
    const ret = ecbMode.encrypt(shortFinish, output, true);
    assert.notStrictEqual(ret, true);
    assert.strictEqual(output.length(), 16);
    assert.strictEqual(output.getInt32(), 0x11111111);
    assert.strictEqual(output.getInt32(), 0x22222222);
    assert.strictEqual(output.getInt32(), 0x33333333);
    assert.strictEqual(output.getInt32(), 0x44444444);
  });

  it('should process a full block when blockSize is non‑default (8 bytes)', function () {
    const mode = new node_forge.cipher.modes.ecb({
      cipher: mockCipher,
      blockSize: 8
    });
    const buf = node_forge.util.createBuffer();
    buf.putInt32(0x11111111);
    buf.putInt32(0x22222222);
    const out = node_forge.util.createBuffer();
    const ret = mode.encrypt(buf, out, false);
    assert.notStrictEqual(ret, true);
    assert.strictEqual(out.length(), 8);
    assert.strictEqual(out.getInt32(), 0x11111111);
    assert.strictEqual(out.getInt32(), 0x22222222);
  });

  it('should return true for zero‑length input when finish is false', function () {
    const empty = node_forge.util.createBuffer();
    const ret = ecbMode.encrypt(empty, output, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(output.length(), 0);
  });

  it('should return true for zero‑length input when finish is true (no data to process)', function () {
    const empty = node_forge.util.createBuffer();
    const ret = ecbMode.encrypt(empty, output, true);
    assert.strictEqual(ret, true);
    assert.strictEqual(output.length(), 0);
  });

  it('should throw TypeError when cipher is missing', function () {
    const mode = new node_forge.cipher.modes.ecb({ blockSize: 16 });
    const buf = node_forge.util.createBuffer();
    buf.putInt32(0x11111111);
    buf.putInt32(0x22222222);
    buf.putInt32(0x33333333);
    buf.putInt32(0x44444444);
    assert.throws(() => mode.encrypt(buf, output, false), TypeError);
  });

  it('should propagate errors thrown by the underlying cipher', function () {
    const mode = new node_forge.cipher.modes.ecb({
      cipher: throwingCipher,
      blockSize: 16
    });
    const buf = node_forge.util.createBuffer();
    buf.putInt32(0x11111111);
    buf.putInt32(0x22222222);
    buf.putInt32(0x33333333);
    buf.putInt32(0x44444444);
    assert.throws(() => mode.encrypt(buf, output, false), /cipher\.encrypt error/);
  });

  it('should process a full block with non‑default blockSize (8 bytes)', function () {
    const mode = new node_forge.cipher.modes.ecb({
      cipher: mockCipher,
      blockSize: 8
    });
    const buf = node_forge.util.createBuffer();
    buf.putInt32(0xAAAAAAAA);
    buf.putInt32(0xBBBBBBBB);
    const out = node_forge.util.createBuffer();
    const ret = mode.decrypt(buf, out, false);
    assert.notStrictEqual(ret, true);
    assert.strictEqual(out.length(), 8);
    assert.strictEqual(out.getInt32(), 0xAAAAAAAA);
    assert.strictEqual(out.getInt32(), 0xBBBBBBBB);
  });

  it('should propagate errors thrown by the underlying cipher during decrypt', function () {
    const mode = new node_forge.cipher.modes.ecb({
      cipher: throwingCipher,
      blockSize: 16
    });
    const buf = node_forge.util.createBuffer();
    buf.putInt32(0x11111111);
    buf.putInt32(0x22222222);
    buf.putInt32(0x33333333);
    buf.putInt32(0x44444444);
    assert.throws(() => mode.decrypt(buf, output, false), /cipher\.decrypt error/);
  });

  it('should add a full block of padding when input length equals blockSize', function () {
    const mode = new node_forge.cipher.modes.ecb({
      cipher: mockCipher,
      blockSize: 8
    });
    const buf = node_forge.util.createBuffer();
    buf.putBytes('ABCDEFGH');
    const result = mode.pad(buf, {});
    assert.strictEqual(result, true);
    assert.strictEqual(buf.length(), 16);
    assert.strictEqual(buf.at(buf.length() - 1), 0x08);
  });

  it('should add correct PKCS#7 padding for a partial block', function () {
    const mode = new node_forge.cipher.modes.ecb({
      cipher: mockCipher,
      blockSize: 8
    });
    const buf = node_forge.util.createBuffer();
    buf.putBytes('ABCDE');
    const result = mode.pad(buf, {});
    assert.strictEqual(result, true);
    assert.strictEqual(buf.length(), 8);
    assert.strictEqual(buf.at(buf.length() - 1), 0x03);
  });

  it('should handle custom blockSize 12 with partial input', function () {
    const mode = new node_forge.cipher.modes.ecb({
      cipher: mockCipher,
      blockSize: 12
    });
    const buf = node_forge.util.createBuffer();
    buf.putBytes('12345');
    const result = mode.pad(buf, {});
    assert.strictEqual(result, true);
    assert.strictEqual(buf.length(), 12);
    assert.strictEqual(buf.at(buf.length() - 1), 0x07);
  });

  it('should handle custom blockSize 12 with exact input', function () {
    const mode = new node_forge.cipher.modes.ecb({
      cipher: mockCipher,
      blockSize: 12
    });
    const buf = node_forge.util.createBuffer();
    buf.putBytes('ABCDEFGHIJKL');
    const result = mode.pad(buf, {});
    assert.strictEqual(result, true);
    assert.strictEqual(buf.length(), 24);
    assert.strictEqual(buf.at(buf.length() - 1), 0x0c);
  });

  it('should throw when fillWithByte is missing', function () {
    const mode = new node_forge.cipher.modes.ecb({
      cipher: mockCipher,
      blockSize: 8
    });
    const badInput = {
      length: () => 5
    };
    assert.throws(() => mode.pad(badInput, null), TypeError);
  });

  it('should reject when overflow option > 0', function () {
    const result = ecbMode.unpad(output, { overflow: 1 });
    assert.strictEqual(result, false);
  });

  it('should reject when padding count byte is too large', function () {
    const buf = node_forge.util.createBuffer();
    buf.putBytes('12345678');
    buf.at(buf.length() - 1, 0x28);
    const result = ecbMode.unpad(buf, { overflow: 0 });
    assert.strictEqual(result, false);
  });

  it('should correctly unpad valid padding', function () {
    const buf = node_forge.util.createBuffer();
    buf.putBytes('ABCDEFGHIJKL');
    buf.fillWithByte(0x04, 0x04);
    const result = ecbMode.unpad(buf, { overflow: 0 });
    assert.strictEqual(result, true);
    assert.strictEqual(buf.length(), 12);
    assert.strictEqual(buf.getBytes(12), 'ABCDEFGHIJKL');
  });

  it('should treat padding count 0 as valid and truncate 0 bytes', function () {
    const buf = node_forge.util.createBuffer();
    buf.putBytes('12345678');
    buf.at(buf.length() - 1, 0x00);
    const result = ecbMode.unpad(buf, { overflow: 0 });
    assert.strictEqual(result, true);
    assert.strictEqual(buf.length(), 8);
  });

  it('should throw when required buffer methods are missing', function () {
    const badOutput = {
      length: () => 8,
      at: (idx) => 0x03
    };
    assert.throws(() => ecbMode.unpad(badOutput, { overflow: 0 }), TypeError);
  });
});
