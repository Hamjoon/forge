const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.cfb.prototype.decrypt', function () {
  let mode;          // instance of CFB mode
  let input;         // forge buffer containing ciphertext
  let output;        // forge buffer that will receive plaintext
  const blockSize = 16; // 128‑bit block size

  // simple mock block cipher that just copies its input to output
  const mockCipher = {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    // decrypt is never called by CFB (it always uses encrypt)
    decrypt: function () {}
  };

  // helper: creates a forge buffer from an array of byte values (0‑255)
  function bufferFromBytes(bytes) {
    const buf = node_forge.util.createBuffer();
    bytes.forEach(b => buf.putByte(b));
    return buf;
  }

  // helper: returns an array of byte values from a forge buffer
  function bytesFromBuffer(buf) {
    const str = buf.getBytes();
    const arr = [];
    for (let i = 0; i < str.length; ++i) {
      arr.push(str.charCodeAt(i) & 0xff);
    }
    return arr;
  }

  before(function () {
    // nothing global to set up
  });

  beforeEach(function () {
    // initialise a fresh CFB mode instance for each test
    mode = new node_forge.cipher.modes.cfb({
      cipher: mockCipher,
      blockSize: blockSize
    });

    // IV: 16‑byte sequence 0x00 … 0x0f
    const ivBytes = Array.from({ length: blockSize }, (_, i) => i);
    const ivBuffer = bufferFromBytes(ivBytes);
    mode.start({ iv: ivBuffer });

    // ciphertext: each byte is ivByte XOR 0xFF (just an arbitrary pattern)
    const ciphertextBytes = ivBytes.map(b => b ^ 0xff);
    input = bufferFromBytes(ciphertextBytes);
    output = node_forge.util.createBuffer(); // empty output buffer
  });

  afterEach(function () {
    // clear references – not strictly required but keeps the test tidy
    mode = null;
    input = null;
    output = null;
  });

  after(function () {
    // no global teardown needed
  });

  it('should correctly decrypt a single full block using the mock cipher', function () {
    // Perform decryption; finish = true because we have no more data
    mode.decrypt(input, output, true);

    // Expected plaintext = ciphertext XOR IV (since mockCipher is identity)
    const ivBytes = Array.from({ length: blockSize }, (_, i) => i);
    const ciphertextBytes = ivBytes.map(b => b ^ 0xff);
    const expectedPlain = ciphertextBytes.map((c, idx) => c ^ ivBytes[idx]);

    const actualPlain = bytesFromBuffer(output);
    assert.deepStrictEqual(actualPlain, expectedPlain);
  });

  it('should correctly handle multiple blocks (stateful chaining)', function () {
    // Prepare two blocks of ciphertext
    const ivBytes = Array.from({ length: blockSize }, (_, i) => i);
    const block1 = ivBytes.map(b => b ^ 0xaa);
    const block2 = ivBytes.map(b => b ^ 0x55);
    const allCipher = block1.concat(block2);
    input = bufferFromBytes(allCipher);
    output = node_forge.util.createBuffer();

    // Decrypt the first block (finish = false) and then the second (finish = true)
    mode.decrypt(input, output, false);
    mode.decrypt(input, output, true);

    // Compute expected plaintext manually:
    // first block: block1 XOR IV
    const plain1 = block1.map((c, i) => c ^ ivBytes[i]);
    // second block: block2 XOR block1 (because CFB uses previous ciphertext as IV)
    const plain2 = block2.map((c, i) => c ^ block1[i]);
    const expectedPlain = plain1.concat(plain2);

    const actualPlain = bytesFromBuffer(output);
    assert.deepStrictEqual(actualPlain, expectedPlain);
  });

  it('CFB.decrypt – empty input (early‑return)', function () {
    input = node_forge.util.createBuffer('');
    output = node_forge.util.createBuffer();

    const ret = mode.decrypt(input, output, false);
    assert.strictEqual(ret, true, 'should return true');
    assert.deepStrictEqual(bytesFromBuffer(output), [], 'output must stay empty');
    // internal state must not change
    assert.strictEqual(mode._partialBytes, 0);
    assert.ok(Array.isArray(mode._inBlock), '_inBlock should still be an array');
  });

  it('CFB.decrypt – full‑block, no prior partial bytes', function () {
    const plain = Array.from({ length: blockSize }, (_, i) => i + 1);
    input = bufferFromBytes(plain);
    output = node_forge.util.createBuffer();

    // decrypt (finish = false) – should process the block and return undefined
    const ret = mode.decrypt(input, output, false);
    assert.strictEqual(ret, undefined);

    // Expected: ciphertext XOR encrypted IV (IV encrypted = IV because mock)
    const iv = Array.from({ length: blockSize }, (_, i) => i);
    const expected = plain.map((c, i) => c ^ iv[i]);

    assert.deepStrictEqual(bytesFromBuffer(output), expected);
    assert.strictEqual(mode._partialBytes, 0, '_partialBytes stays 0');
    // _inBlock should now hold the raw ciphertext block
    const inBlockBytes = [];
    mode._inBlock.forEach(w => {
      inBlockBytes.push((w >>> 24) & 0xff);
      inBlockBytes.push((w >>> 16) & 0xff);
      inBlockBytes.push((w >>> 8) & 0xff);
      inBlockBytes.push(w & 0xff);
    });
    assert.deepStrictEqual(inBlockBytes, plain);
  });

  it('CFB.decrypt – partial block, not finished', function () {
    const partial = [0x01, 0x02, 0x03, 0x04]; // 4 bytes
    input = bufferFromBytes(partial);
    output = node_forge.util.createBuffer();

    const ret = mode.decrypt(input, output, false);
    assert.strictEqual(ret, true, 'should return true for partial block');

    // Encrypted IV = IV (identity); XOR first 4 bytes
    const iv = Array.from({ length: blockSize }, (_, i) => i);
    const expectedPartial = partial.map((b, i) => b ^ iv[i]);

    // Only 4 bytes should be emitted; _partialBytes becomes 4 (bytes processed)
    assert.deepStrictEqual(bytesFromBuffer(output), expectedPartial);
    assert.strictEqual(mode._partialBytes, partial.length,
      `_partialBytes should be ${partial.length}`);
    // _inBlock must stay the original IV because block never completed
    const inBlockBytes = [];
    mode._inBlock.forEach(w => {
      inBlockBytes.push((w >>> 24) & 0xff);
      inBlockBytes.push((w >>> 16) & 0xff);
      inBlockBytes.push((w >>> 8) & 0xff);
      inBlockBytes.push(w & 0xff);
    });
    assert.deepStrictEqual(inBlockBytes, iv);
  });

  it('CFB.decrypt – partial block, finish = true', function () {
    const partial = [0x01, 0x02, 0x03, 0x04];
    input = bufferFromBytes(partial);
    output = node_forge.util.createBuffer();

    const ret = mode.decrypt(input, output, true);
    assert.strictEqual(ret, undefined, 'should not return true when finish');

    const iv = Array.from({ length: blockSize }, (_, i) => i);
    const expected = partial.map((b, i) => b ^ iv[i]);

    assert.deepStrictEqual(bytesFromBuffer(output), expected);
    assert.strictEqual(mode._partialBytes, 0, '_partialBytes reset to 0');
    // _inBlock stays unchanged (block never completed)
    const inBlockBytes = [];
    mode._inBlock.forEach(w => {
      inBlockBytes.push((w >>> 24) & 0xff);
      inBlockBytes.push((w >>> 16) & 0xff);
      inBlockBytes.push((w >>> 8) & 0xff);
      inBlockBytes.push(w & 0xff);
    });
    assert.deepStrictEqual(inBlockBytes, iv);
  });

  it('CFB.decrypt – previous partial bytes present', function () {
    // simulate a prior call that left 8 pending bytes
    mode._partialBytes = 8;

    const block = Array.from({ length: blockSize }, (_, i) => i + 1);
    input = bufferFromBytes(block);
    output = node_forge.util.createBuffer();

    mode.decrypt(input, output, false);

    // XOR of block with IV (identity encryption) yields block ^ iv
    const iv = Array.from({ length: blockSize }, (_, i) => i);
    const xorBlock = block.map((b, i) => b ^ iv[i]);

    // First 8 bytes are discarded, last 8 bytes should be emitted
    const expected = xorBlock.slice(8);
    assert.deepStrictEqual(bytesFromBuffer(output), expected);
    assert.strictEqual(mode._partialBytes, 0, '_partialBytes cleared');

    // _inBlock should now be the raw ciphertext block
    const inBlockBytes = [];
    mode._inBlock.forEach(w => {
      inBlockBytes.push((w >>> 24) & 0xff);
      inBlockBytes.push((w >>> 16) & 0xff);
      inBlockBytes.push((w >>> 8) & 0xff);
      inBlockBytes.push(w & 0xff);
    });
    assert.deepStrictEqual(inBlockBytes, block);
  });

  it('CFB.decrypt – throws when start not called', function () {
    // create a fresh mode but deliberately skip start()
    const unstarted = new node_forge.cipher.modes.cfb({
      cipher: mockCipher,
      blockSize: blockSize
    });
    const buf = bufferFromBytes([0x01, 0x02, 0x03, 0x04]);

    assert.throws(() => {
      unstarted.decrypt(buf, node_forge.util.createBuffer(), false);
    }, /Invalid IV parameter|TypeError/);
  });

  it('CFB.decrypt – multiple full blocks in a single input (only first block processed)', function () {
    const block1 = Array(blockSize).fill(0x00);
    const block2 = [
      0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88,
      0x99, 0xaa, 0xbb, 0xcc, 0xdd, 0xee, 0xff, 0x00
    ];
    input = bufferFromBytes(block1.concat(block2));
    output = node_forge.util.createBuffer();

    mode.decrypt(input, output, false);

    // Since mockCipher encrypts IV (which is 0..15) to itself,
    // XOR of block1 with IV yields block1 ^ iv
    const iv = Array.from({ length: blockSize }, (_, i) => i);
    const expected = block1.map((b, i) => b ^ iv[i]);

    assert.deepStrictEqual(bytesFromBuffer(output), expected);
    // Input buffer should still contain the second block (read pointer at 16)
    assert.strictEqual(input.read, blockSize, 'input.read should point after first block');
    // _partialBytes stays 0 and _inBlock updated to first ciphertext block
    assert.strictEqual(mode._partialBytes, 0);
    const inBlockBytes = [];
    mode._inBlock.forEach(w => {
      inBlockBytes.push((w >>> 24) & 0xff);
      inBlockBytes.push((w >>> 16) & 0xff);
      inBlockBytes.push((w >>> 8) & 0xff);
      inBlockBytes.push(w & 0xff);
    });
    assert.deepStrictEqual(inBlockBytes, block1);
  });

  it('CFB.decrypt – partial block with existing _partialBytes and finish = true', function () {
    // previous call left 5 pending bytes
    mode._partialBytes = 5;

    const inputBytes = [0x01, 0x02, 0x03, 0x04, 0x05, 0x06];
    input = bufferFromBytes(inputBytes);
    output = node_forge.util.createBuffer();

    mode.decrypt(input, output, true);

    // Encrypted IV = IV; XOR of first 6 bytes with IV yields:
    const iv = Array.from({ length: blockSize }, (_, i) => i);
    const xorFull = inputBytes.map((b, i) => b ^ iv[i]);

    // First 5 bytes are already pending, so only the 6th byte should be emitted
    const expected = [xorFull[5]];
    assert.deepStrictEqual(bytesFromBuffer(output), expected);
    assert.strictEqual(mode._partialBytes, 0, '_partialBytes reset');
    // Block never completed, _inBlock unchanged
    const inBlockBytes = [];
    mode._inBlock.forEach(w => {
      inBlockBytes.push((w >>> 24) & 0xff);
      inBlockBytes.push((w >>> 16) & 0xff);
      inBlockBytes.push((w >>> 8) & 0xff);
      inBlockBytes.push(w & 0xff);
    });
    assert.deepStrictEqual(inBlockBytes, iv);
  });

  it('CFB.decrypt – empty input with finish = true (early‑return)', function () {
    input = node_forge.util.createBuffer('');
    output = node_forge.util.createBuffer();

    const ret = mode.decrypt(input, output, true);
    assert.strictEqual(ret, true);
    assert.deepStrictEqual(bytesFromBuffer(output), [], 'output stays empty');
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('CFB.decrypt – start with IV supplied as a string and decrypt a full block', function () {
    const ivString = '\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0a\x0b\x0c\x0d\x0e\x0f';
    const cfb = new node_forge.cipher.modes.cfb({
      cipher: mockCipher,
      blockSize: blockSize
    });
    cfb.start({ iv: ivString });

    const ciphertext = [
      0xaa, 0xbb, 0xcc, 0xdd, 0xee, 0xff, 0x00, 0x11,
      0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88, 0x99
    ];
    input = bufferFromBytes(ciphertext);
    output = node_forge.util.createBuffer();

    cfb.decrypt(input, output, false);

    // IV encrypted = IV (identity), so output = ciphertext XOR IV
    const ivBytes = Array.from({ length: blockSize }, (_, i) => i);
    const expected = ciphertext.map((c, i) => c ^ ivBytes[i]);

    assert.deepStrictEqual(bytesFromBuffer(output), expected);
    assert.strictEqual(cfb._partialBytes, 0);
    // _inBlock should now be the raw ciphertext block
    const inBlockBytes = [];
    cfb._inBlock.forEach(w => {
      inBlockBytes.push((w >>> 24) & 0xff);
      inBlockBytes.push((w >>> 16) & 0xff);
      inBlockBytes.push((w >>> 8) & 0xff);
      inBlockBytes.push(w & 0xff);
    });
    assert.deepStrictEqual(inBlockBytes, ciphertext);
  });

  it('CFB.decrypt – throws when cipher is not provided', function () {
    const cfbNoCipher = new node_forge.cipher.modes.cfb({
      blockSize: blockSize // no cipher option
    });
    const ivBytes = Array.from({ length: blockSize }, (_, i) => i);
    cfbNoCipher.start({ iv: bufferFromBytes(ivBytes) });

    const buf = bufferFromBytes([0x01, 0x02, 0x03, 0x04,
                                 0x05, 0x06, 0x07, 0x08,
                                 0x09, 0x0a, 0x0b, 0x0c,
                                 0x0d, 0x0e, 0x0f, 0x10]);

    assert.throws(() => {
      cfbNoCipher.decrypt(buf, node_forge.util.createBuffer(), false);
    }, /encrypt is not a function|TypeError/);
  });

  it('CFB.decrypt – handles 1‑byte input (partial block, not finished)', function () {
    input = node_forge.util.createBuffer('\x01');
    output = node_forge.util.createBuffer();

    const ret = mode.decrypt(input, output, false);
    assert.strictEqual(ret, true);
    const iv = Array.from({ length: blockSize }, (_, i) => i);
    const expected = [0x01 ^ iv[0]];
    assert.deepStrictEqual(bytesFromBuffer(output), expected);
    assert.strictEqual(mode._partialBytes, 1);
  });

  it('CFB.decrypt – handles 3‑byte input with finish = true (partial block, finished)', function () {
    input = node_forge.util.createBuffer('\x01\x02\x03');
    output = node_forge.util.createBuffer();

    const ret = mode.decrypt(input, output, true);
    assert.strictEqual(ret, undefined);
    const iv = Array.from({ length: blockSize }, (_, i) => i);
    const expected = [0x01 ^ iv[0], 0x02 ^ iv[1], 0x03 ^ iv[2]];
    assert.deepStrictEqual(bytesFromBuffer(output), expected);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('CFB.decrypt – throws when input is not a forge buffer (null)', function () {
    output = node_forge.util.createBuffer();

    assert.throws(() => {
      mode.decrypt(null, output, false);
    }, /cannot read property 'length'|TypeError/);
  });

  it('CFB.decrypt – propagates error thrown by underlying cipher.encrypt', function () {
    const badCipher = {
      encrypt: function () {
        throw new Error('cipher error');
      },
      decrypt: function () {}
    };
    const badMode = new node_forge.cipher.modes.cfb({
      cipher: badCipher,
      blockSize: blockSize
    });
    const ivBytes = Array.from({ length: blockSize }, (_, i) => i);
    badMode.start({ iv: bufferFromBytes(ivBytes) });

    const buf = bufferFromBytes(Array(blockSize).fill(0x00));

    assert.throws(() => {
      badMode.decrypt(buf, node_forge.util.createBuffer(), false);
    }, /cipher error/);
  });
});
