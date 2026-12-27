const assert = require('assert');
const node_forge = require('node-forge');

describe('util.binary.baseN.encode', function () {
  // common variables
  let alphabet;
  let inputBytes;
  let forgeByteBuffer;

  before(function () {
    // Base58 alphabet (commonly used in Bitcoin)
    alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  });

  beforeEach(function () {
    // fresh Uint8Array for each test
    inputBytes = new Uint8Array([0, 1, 2, 255]);

    // forge ByteBuffer containing the same bytes
    forgeByteBuffer = node_forge.util.createBuffer();
    for (let i = 0; i < inputBytes.length; ++i) {
      forgeByteBuffer.putByte(inputBytes[i]);
    }
  });

  afterEach(function () {
    // no special cleanup required
  });

  after(function () {
    // nothing to tear down
  });

  it('should encode a Uint8Array and decode back to the original bytes', function () {
    const encoded = node_forge.util.binary.baseN.encode(inputBytes, alphabet);
    const decoded = node_forge.util.binary.baseN.decode(encoded, alphabet);

    // decode returns a Buffer in Node, otherwise a Uint8Array
    if (Buffer.isBuffer(decoded)) {
      assert.deepStrictEqual(Buffer.from(decoded), Buffer.from(inputBytes));
    } else {
      assert.deepStrictEqual(decoded, inputBytes);
    }
  });

  it('should respect the maxline option and insert CRLF line breaks', function () {
    const maxline = 5;
    const encoded = node_forge.util.binary.baseN.encode(inputBytes, alphabet, maxline);
    const lines = encoded.split('\r\n');

    // every line length must be <= maxline
    lines.forEach(line => {
      assert.ok(line.length <= maxline, `Line length ${line.length} exceeds maxline ${maxline}`);
    });
  });

  it('should encode a forge ByteBuffer in the same way as a Uint8Array', function () {
    const encodedFromBuffer = node_forge.util.binary.baseN.encode(forgeByteBuffer, alphabet);
    const encodedFromArray = node_forge.util.binary.baseN.encode(inputBytes, alphabet);
    assert.strictEqual(encodedFromBuffer, encodedFromArray);

    const decoded = node_forge.util.binary.baseN.decode(encodedFromBuffer, alphabet);
    if (Buffer.isBuffer(decoded)) {
      assert.deepStrictEqual(Buffer.from(decoded), Buffer.from(inputBytes));
    } else {
      assert.deepStrictEqual(decoded, inputBytes);
    }
  });

  it('should throw TypeError when alphabet is not a string', function () {
    assert.throws(() => {
      node_forge.util.binary.baseN.encode(inputBytes, 123);
    }, TypeError);
  });

  it('should throw TypeError when maxline is not a number', function () {
    assert.throws(() => {
      node_forge.util.binary.baseN.encode(inputBytes, alphabet, 'not-a-number');
    }, TypeError);
  });
});
