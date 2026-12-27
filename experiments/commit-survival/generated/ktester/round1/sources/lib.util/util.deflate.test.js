const assert = require('assert');
const node_forge = require('node-forge');
const zlib = require('zlib');

describe('util.deflate', function () {
  // mock flash‑like API that mimics the real deflate method
  let api;

  // helper: turn a Buffer into a binary‑encoded string (one byte per char)
  function bufferToBinary(buf) {
    return Buffer.from(buf).toString('binary');
  }

  before(function () {
    // nothing global to set up
  });

  beforeEach(function () {
    // create a fresh mock API for each test
    api = {
      /**
       * Simulate the flash API's deflate method.
       * It receives a binary string, compresses it with zlib (which
       * produces a zlib‑wrapped DEFLATE stream), and returns an object
       * whose `rval` property is a base64‑encoded version of that binary
       * string – exactly what `util.deflate` expects.
       *
       * @param {string} bytes – binary string to compress
       * @returns {{rval:string}}
       */
      deflate(bytes) {
        // Node's zlib.deflateSync returns a Buffer containing the zlib
        // header, DEFLATE data, and Adler‑32 trailer.
        const compressedBuf = zlib.deflateSync(Buffer.from(bytes, 'binary'));

        // Convert the Buffer to a binary string (forge's raw format)
        const binary = bufferToBinary(compressedBuf);

        // Encode that binary string as base64 using forge's own encoder
        const b64 = node_forge.util.encode64(binary);

        // Return the shape the real flash API would return
        return { rval: b64 };
      }
    };
  });

  afterEach(function () {
    // no per‑test teardown needed
  });

  after(function () {
    // nothing to clean up globally
  });

  it('should return full zlib data when raw is false', function () {
    const input = 'hello world';

    // Expected result: the exact binary string produced by zlib.deflateSync
    const expectedBuf = zlib.deflateSync(Buffer.from(input, 'binary'));
    const expectedBinary = bufferToBinary(expectedBuf);

    const result = node_forge.util.deflate(api, input, false);
    assert.strictEqual(result, expectedBinary, 'deflate without raw should return full zlib data');
  });

  it('should strip zlib header and trailer when raw is true', function () {
    const input = 'hello world';

    // Full compressed data (zlib format)
    const fullBuf = zlib.deflateSync(Buffer.from(input, 'binary'));

    // Strip the first 2 bytes (header) and the last 4 bytes (Adler‑32 trailer)
    const rawBuf = fullBuf.slice(2, fullBuf.length - 4);
    const expectedRawBinary = bufferToBinary(rawBuf);

    const result = node_forge.util.deflate(api, input, true);
    assert.strictEqual(result, expectedRawBinary, 'deflate with raw should return only DEFLATE data');
  });

  it('should correctly handle empty input', function () {
    const input = '';

    const fullBuf = zlib.deflateSync(Buffer.from(input, 'binary'));
    const expectedFull = bufferToBinary(fullBuf);
    const expectedRaw = bufferToBinary(fullBuf.slice(2, fullBuf.length - 4));

    const resultFull = node_forge.util.deflate(api, input, false);
    const resultRaw = node_forge.util.deflate(api, input, true);

    assert.strictEqual(resultFull, expectedFull, 'empty input – full data');
    assert.strictEqual(resultRaw, expectedRaw, 'empty input – raw data');
  });
});
