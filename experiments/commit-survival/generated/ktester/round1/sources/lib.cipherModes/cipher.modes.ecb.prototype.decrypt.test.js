const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');

describe('cipher.modes.ecb.prototype.decrypt', function () {
  // mock cipher that simply copies the input block to the output block
  const mockCipher = {
    encrypt: function (/*inBlock, outBlock*/) {
      // not used for decrypt tests
    },
    decrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i]; // identity operation
      }
    }
  };

  let ecbMode;      // instance of modes.ecb
  let inputBuf;     // forge buffer used as input
  let outputBuf;    // forge buffer used as output

  before(function () {
    // create an ECB mode object with the mock cipher
    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: mockCipher,
      blockSize: 16 // default, but explicit for clarity
    });
  });

  beforeEach(function () {
    // fresh buffers for each test
    inputBuf = node_forge.util.createBuffer();
    outputBuf = node_forge.util.createBuffer();
  });

  afterEach(function () {
    // clear references (helps GC in long test suites)
    inputBuf = null;
    outputBuf = null;
  });

  after(function () {
    // nothing special to clean up
  });

  it('should return true and leave output unchanged when input is smaller than a block and finish is false', function () {
    // 8‑byte input (half a block)
    inputBuf.putBytes('abcdefgh'); // 8 bytes
    const ret = ecbMode.decrypt(inputBuf, outputBuf, false);
    assert.strictEqual(ret, true, 'decrypt should return true for insufficient input');
    assert.strictEqual(outputBuf.length(), 0, 'output buffer should remain empty');
  });

  it('should decrypt a full block and write the same data to output (identity cipher)', function () {
    // Prepare a full 16‑byte block: 0x00010203 0x04050607 0x08090a0b 0x0c0d0e0f
    const blockInts = [0x00010203, 0x04050607, 0x08090a0b, 0x0c0d0e0f];
    blockInts.forEach(i => inputBuf.putInt32(i));

    const ret = ecbMode.decrypt(inputBuf, outputBuf, true);
    // decrypt returns undefined when it processes a block (no explicit return)
    assert.strictEqual(ret, undefined, 'decrypt should not return a value for a processed block');

    // Verify output contains the same 4 integers
    const resultInts = [
      outputBuf.getInt32(),
      outputBuf.getInt32(),
      outputBuf.getInt32(),
      outputBuf.getInt32()
    ];
    assert.deepStrictEqual(resultInts, blockInts, 'output should match the input block');
  });

    it('returns true and does nothing when input < blockSize and finish is false', function () {
        const stub = makeStubCipher(0);
        const ecb = new forge.cipher.modes.ecb({cipher: stub, blockSize: 16});
    
        const input = createMockBuffer({ints: [], length: 8}); // 8 bytes < 16
        const output = createMockBuffer({ints: []});
    
        const ret = ecb.decrypt(input, output, false);
        assert.strictEqual(ret, true, 'should return true for early exit');
        assert.deepStrictEqual(output._written, [], 'output must stay empty');
        assert.strictEqual(stub.lastIn, null, 'cipher.decrypt must not be called');
      });

    it('returns true and does nothing when input length is 0 even if finish is true', function () {
        const stub = makeStubCipher(0);
        const ecb = new forge.cipher.modes.ecb({cipher: stub, blockSize: 16});
    
        const input = createMockBuffer({ints: [], length: 0});
        const output = createMockBuffer({ints: []});
    
        const ret = ecb.decrypt(input, output, true);
        assert.strictEqual(ret, true);
        assert.deepStrictEqual(output._written, []);
        assert.strictEqual(stub.lastIn, null);
      });

    it('processes a full block and writes transformed data (identity cipher)', function () {
        const mask = 0x0; // identity transformation
        const stub = makeStubCipher(mask);
        const ecb = new forge.cipher.modes.ecb({cipher: stub, blockSize: 16});
    
        const block = [0x00010203, 0x04050607, 0x08090a0b, 0x0c0d0e0f];
        const input = createMockBuffer({ints: block});
        const output = createMockBuffer({ints: []});
    
        const ret = ecb.decrypt(input, output, true);
        assert.strictEqual(ret, undefined, 'no explicit return value for processed block');
        assert.deepStrictEqual(output._written, block, 'output must match input (identity)');
        assert.deepStrictEqual(stub.lastIn, block, 'cipher.decrypt must receive the input block');
      });

    it('processes a block when finish is true even if input length < blockSize', function () {
        const mask = 0xBBBBBBBB;
        const stub = makeStubCipher(mask);
        const ecb = new forge.cipher.modes.ecb({cipher: stub, blockSize: 16});
    
        // length() reports 8 bytes, but we still provide four 32‑bit words.
        const inputInts = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
        const input = createMockBuffer({ints: inputInts, length: 8});
        const output = createMockBuffer({ints: []});
    
        const ret = ecb.decrypt(input, output, true);
        assert.strictEqual(ret, undefined);
        const expected = inputInts.map(v => v ^ mask);
        assert.deepStrictEqual(output._written, expected);
        assert.deepStrictEqual(stub.lastIn, inputInts);
      });

    it('honours a custom blockSize of 8 bytes', function () {
        const mask = 0xA0A0A0A0;
        const stub = makeStubCipher(mask);
        const ecb = new forge.cipher.modes.ecb({cipher: stub, blockSize: 8});
    
        const inputInts = [0xA1A2A3A4, 0xB1B2B3B4];
        const input = createMockBuffer({ints: inputInts, length: 8});
        const output = createMockBuffer({ints: []});
    
        const ret = ecb.decrypt(input, output, false);
        assert.strictEqual(ret, undefined);
        const expected = inputInts.map(v => v ^ mask);
        assert.deepStrictEqual(output._written, expected);
        assert.deepStrictEqual(stub.lastIn, inputInts);
      });

    it('processes only the first block when more than one block is available', function () {
        const mask = 0xF0F0F0F0;
        const stub = makeStubCipher(mask);
        const ecb = new forge.cipher.modes.ecb({cipher: stub, blockSize: 16});
    
        const inputInts = [
          0x01020304, 0x05060708, 0x090A0B0C, 0x0D0E0F10, // block 1
          0x11121314, 0x15161718, 0x191A1B1C, 0x1D1E1F20  // block 2 (should stay unread)
        ];
        const input = createMockBuffer({ints: inputInts, length: 32});
        const output = createMockBuffer({ints: []});
    
        const ret = ecb.decrypt(input, output, false);
        assert.strictEqual(ret, undefined);
    
        // Expected output = first block XORed with mask
        const expected = inputInts.slice(0, 4).map(v => v ^ mask);
        assert.deepStrictEqual(output._written, expected);
    
        // Verify that `getInt32` was called exactly four times (one block)
        assert.strictEqual(input._getCalls.length, 4, 'should read only one block');
        // Cipher should have been called with the first block only
        assert.deepStrictEqual(stub.lastIn, inputInts.slice(0, 4));
      });

    it('processes a full block when finish is true and length equals blockSize', function () {
        const mask = 0xFFFFFFFF;
        const stub = makeStubCipher(mask);
        const ecb = new forge.cipher.modes.ecb({cipher: stub, blockSize: 16});
    
        const inputInts = [0xDEADBEEF, 0xFEEDC0DE, 0xCAFEBABE, 0x0BADF00D];
        const input = createMockBuffer({ints: inputInts, length: 16});
        const output = createMockBuffer({ints: []});
    
        const ret = ecb.decrypt(input, output, true);
        assert.strictEqual(ret, undefined);
    
        const expected = inputInts.map(v => v ^ mask);
        assert.deepStrictEqual(output._written, expected);
        assert.deepStrictEqual(stub.lastIn, inputInts);
      });
});
