const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.ecb.prototype.pad', function () {
  // dummy cipher – pad() does not use encrypt/decrypt, but ECB needs a cipher object
  const dummyCipher = {
    encrypt: function () {},
    decrypt: function () {}
  };

  let ecbMode;
  let buffer;

  before(function () {
    // runs once before all tests – nothing special needed here
  });

  beforeEach(function () {
    // create a fresh ECB mode instance for each test
    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: dummyCipher,
      blockSize: 16
    });
    // start with an empty buffer; tests will fill it as needed
    buffer = node_forge.util.createBuffer();
  });

  afterEach(function () {
    // clean references (not strictly required but keeps test isolation)
    ecbMode = null;
    buffer = null;
  });

  after(function () {
    // final cleanup if needed
  });

  it('should pad an empty buffer with a full block of 0x10 bytes', function () {
    // buffer length = 0
    const result = ecbMode.pad(buffer, {});
    assert.strictEqual(result, true, 'pad should return true');

    // after padding length should be exactly blockSize (16)
    assert.strictEqual(buffer.length(), 16, 'buffer length after padding');

    // every byte should be 0x10 (decimal 16)
    for (let i = 0; i < 16; ++i) {
      assert.strictEqual(buffer.at(i), 0x10, `byte ${i} should be 0x10`);
    }
  });

  it('should pad a partially filled buffer with correct PKCS#7 bytes', function () {
    // fill buffer with 5 arbitrary bytes
    buffer.putBytes('hello'); // length = 5
    const result = ecbMode.pad(buffer, {});
    assert.strictEqual(result, true, 'pad should return true');

    // expected padding length = blockSize - 5 = 11
    const expectedPadLen = 11;
    const totalLen = 5 + expectedPadLen;
    assert.strictEqual(buffer.length(), totalLen, 'buffer length after padding');

    // verify original bytes are unchanged
    const original = buffer.getBytes(5);
    assert.strictEqual(original, 'hello', 'original data preserved');

    // verify padding bytes
    for (let i = 5; i < totalLen; ++i) {
      assert.strictEqual(buffer.at(i), expectedPadLen,
        `padding byte ${i - 5} should be ${expectedPadLen}`);
    }
  });

  it('should add a full block of padding when input length equals blockSize', function () {
    // fill buffer with exactly one block (16 bytes)
    const oneBlock = Buffer.alloc(16, 0xAB); // arbitrary data
    buffer.putBytes(oneBlock.toString('binary'));
    assert.strictEqual(buffer.length(), 16, 'pre‑condition: buffer is one block');

    const result = ecbMode.pad(buffer, {});
    assert.strictEqual(result, true, 'pad should return true');

    // after padding we expect 32 bytes total (original 16 + padding block 16)
    assert.strictEqual(buffer.length(), 32, 'buffer length after padding');

    // verify the second block is all 0x10
    for (let i = 16; i < 32; ++i) {
      assert.strictEqual(buffer.at(i), 0x10,
        `padding byte ${i - 16} should be 0x10`);
    }
  });

    it('pads an empty buffer with a full block of 0x10 bytes', function () {
        const result = ecbMode.pad(buffer, {});
        assert.strictEqual(result, true, 'pad should return true');
        assert.strictEqual(buffer.length(), 16, 'buffer length after padding');
    
        for (let i = 0; i < 16; ++i) {
          assert.strictEqual(buffer.at(i), 0x10, `byte ${i} should be 0x10`);
        }
      });

    it('pads a partially filled buffer with correct PKCS#7 bytes', function () {
        buffer.putBytes('hello'); // length = 5
        const result = ecbMode.pad(buffer, {});
        assert.strictEqual(result, true, 'pad should return true');
    
        const expectedPad = 11; // 16 - 5
        assert.strictEqual(buffer.length(), 5 + expectedPad, 'buffer length after padding');
    
        // original data unchanged
        const original = buffer.getBytes(5);
        assert.strictEqual(original, 'hello', 'original data preserved');
    
        // padding bytes
        for (let i = 5; i < 16; ++i) {
          assert.strictEqual(buffer.at(i), expectedPad, `padding byte ${i - 5} should be ${expectedPad}`);
        }
      });

    it('adds a full block of padding when input length equals blockSize', function () {
        const oneBlock = Buffer.alloc(16, 0xAB); // arbitrary data
        buffer.putBytes(oneBlock.toString('binary'));
        assert.strictEqual(buffer.length(), 16, 'pre‑condition: buffer is one block');
    
        const result = ecbMode.pad(buffer, {});
        assert.strictEqual(result, true, 'pad should return true');
        assert.strictEqual(buffer.length(), 32, 'buffer length after padding');
    
        // second block should be all 0x10
        for (let i = 16; i < 32; ++i) {
          assert.strictEqual(buffer.at(i), 0x10, `padding byte ${i - 16} should be 0x10`);
        }
      });

    it('pads correctly with a custom blockSize = 8 (short input)', function () {
        const mode8 = new node_forge.cipher.modes.ecb({ cipher: dummyCipher, blockSize: 8 });
        const buf = node_forge.util.createBuffer('12345'); // length = 5
        const result = mode8.pad(buf, {});
        assert.strictEqual(result, true);
        assert.strictEqual(buf.length(), 8);
        // last 3 bytes must be 0x03
        for (let i = 5; i < 8; ++i) {
          assert.strictEqual(buf.at(i), 0x03);
        }
      });

    it('pads correctly with a custom blockSize = 8 (exact block)', function () {
        const mode8 = new node_forge.cipher.modes.ecb({ cipher: dummyCipher, blockSize: 8 });
        const buf = node_forge.util.createBuffer('ABCDEFGH'); // length = 8
        const result = mode8.pad(buf, {});
        assert.strictEqual(result, true);
        assert.strictEqual(buf.length(), 16);
        // second block: 8 bytes of value 0x08
        for (let i = 8; i < 16; ++i) {
          assert.strictEqual(buf.at(i), 0x08);
        }
      });

    it('pads correctly with a custom blockSize = 24 (empty input)', function () {
        const mode24 = new node_forge.cipher.modes.ecb({ cipher: dummyCipher, blockSize: 24 });
        const buf = node_forge.util.createBuffer(); // empty
        const result = mode24.pad(buf, {});
        assert.strictEqual(result, true);
        assert.strictEqual(buf.length(), 24);
        for (let i = 0; i < 24; ++i) {
          assert.strictEqual(buf.at(i), 0x18); // 24 decimal
        }
      });

    it('pads correctly with a custom blockSize = 24 (23‑byte input)', function () {
        const mode24 = new node_forge.cipher.modes.ecb({ cipher: dummyCipher, blockSize: 24 });
        const buf = node_forge.util.createBuffer('X'.repeat(23));
        const result = mode24.pad(buf, {});
        assert.strictEqual(result, true);
        assert.strictEqual(buf.length(), 24);
        // last byte should be 0x01
        assert.strictEqual(buf.at(23), 0x01);
      });

    it('pads correctly when called twice on the same buffer', function () {
        buffer.putBytes('1234567890'); // length = 10
        // first pad → 6 bytes of 0x06
        const first = ecbMode.pad(buffer, {});
        assert.strictEqual(first, true);
        assert.strictEqual(buffer.length(), 16);
        for (let i = 10; i < 16; ++i) {
          assert.strictEqual(buffer.at(i), 0x06);
        }
    
        // second pad → full block of 0x10
        const second = ecbMode.pad(buffer, {});
        assert.strictEqual(second, true);
        assert.strictEqual(buffer.length(), 32);
        for (let i = 16; i < 32; ++i) {
          assert.strictEqual(buffer.at(i), 0x10);
        }
      });

    it('pads correctly with blockSize = 7 (short input)', function () {
        const mode7 = new node_forge.cipher.modes.ecb({ cipher: dummyCipher, blockSize: 7 });
        const buf = node_forge.util.createBuffer('ABC'); // length = 3
        const result = mode7.pad(buf, {});
        assert.strictEqual(result, true);
        assert.strictEqual(buf.length(), 7);
        // last 4 bytes must be 0x04
        for (let i = 3; i < 7; ++i) {
          assert.strictEqual(buf.at(i), 0x04);
        }
      });

    it('pads correctly with blockSize = 7 (exact block)', function () {
        const mode7 = new node_forge.cipher.modes.ecb({ cipher: dummyCipher, blockSize: 7 });
        const buf = node_forge.util.createBuffer('ABCDEFG'); // length = 7
        const result = mode7.pad(buf, {});
        assert.strictEqual(result, true);
        assert.strictEqual(buf.length(), 14);
        // second block: 7 bytes of 0x07
        for (let i = 7; i < 14; ++i) {
          assert.strictEqual(buf.at(i), 0x07);
        }
      });

    it('throws when input length exceeds blockSize (default 16)', function () {
        const buf = node_forge.util.createBuffer('A'.repeat(20)); // length 20 > 16
        assert.throws(() => {
          ecbMode.pad(buf, {});
        }, /fillWithByte|invalid|negative/, 'expected error due to negative padding');
      });

    it('throws when blockSize > 255 causes padding byte out of range', function () {
        const mode300 = new node_forge.cipher.modes.ecb({ cipher: dummyCipher, blockSize: 300 });
        const buf = node_forge.util.createBuffer(); // empty
        assert.throws(() => {
          mode300.pad(buf, {});
        }, /fillWithByte|out of range/, 'expected error because padding byte > 255');
      });

    it('throws when blockSize = 0 and input is non‑empty', function () {
        const mode0 = new node_forge.cipher.modes.ecb({ cipher: dummyCipher, blockSize: 0 });
        const buf = node_forge.util.createBuffer('XYZ');
        assert.throws(() => {
          mode0.pad(buf, {});
        }, /fillWithByte|negative/, 'expected error due to negative padding');
      });

    it('throws TypeError when input buffer is null', function () {
        assert.throws(() => {
          ecbMode.pad(null, {});
        }, TypeError, 'expected TypeError when calling length() on null');
      });

    it('throws TypeError when input lacks fillWithByte method', function () {
        const fake = { length: () => 5 };
        assert.throws(() => {
          ecbMode.pad(fake, {});
        }, TypeError, 'expected TypeError when calling fillWithByte on non‑buffer');
      });
});
