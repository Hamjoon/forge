const assert = require('assert');
const node_forge = require('node-forge');

describe('util.binary.baseN.encode', function () {
  // Common test data
  let base64Alphabet;
  let inputUint8;
  let inputBuffer;

  before(function () {
    // Alphabet for Base64 (standard)
    base64Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    // Uint8Array version of the string "hello world"
    inputUint8 = new Uint8Array(Buffer.from('hello world', 'utf8'));
    // Forge ByteBuffer version of the same data
    inputBuffer = node_forge.util.createBuffer(inputUint8);
  });

  beforeEach(function () {
    // No per‑test state needed at the moment
  });

  afterEach(function () {
    // No per‑test cleanup needed at the moment
  });

  after(function () {
    // No global cleanup needed
  });

  it('should correctly encode a Uint8Array using Base64 alphabet', function () {
    const encoded = node_forge.util.binary.baseN.encode(inputUint8, base64Alphabet);
    // Expected value from Node's Buffer base64 implementation
    const expected = Buffer.from('hello world', 'utf8').toString('base64');
    assert.strictEqual(encoded, expected);
  });

  it('should correctly encode a Forge ByteBuffer using Base64 alphabet', function () {
    const encoded = node_forge.util.binary.baseN.encode(inputBuffer, base64Alphabet);
    const expected = Buffer.from('hello world', 'utf8').toString('base64');
    assert.strictEqual(encoded, expected);
  });

  it('should insert line breaks when maxline is provided', function () {
    // Use a small maxline to force wrapping
    const maxline = 8;
    const encoded = node_forge.util.binary.baseN.encode(inputUint8, base64Alphabet, maxline);
    // Manually insert CRLF every 8 characters
    const raw = Buffer.from('hello world', 'utf8').toString('base64');
    const regex = new RegExp(`.{1,${maxline}}`, 'g');
    const expected = raw.match(regex).join('\r\n');
    assert.strictEqual(encoded, expected);
  });

  it('should throw TypeError when alphabet is not a string', function () {
    assert.throws(() => {
      node_forge.util.binary.baseN.encode(inputUint8, 12345);
    }, TypeError);
  });

  it('should throw TypeError when maxline is provided but not a number', function () {
    assert.throws(() => {
      node_forge.util.binary.baseN.encode(inputUint8, base64Alphabet, 'not-a-number');
    }, TypeError);
  });
});
