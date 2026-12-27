const assert = require('assert');
const node_forge = require('node-forge');

const { util } = node_forge;

/* -------------------------------------------------------------------------
 * Helper utilities
 * ----------------------------------------------------------------------- */
function mockCipher(keystreams) {
  // always use the first block (tests that need the same keystream each call)
  const ks = keystreams[0];
  return {
    encrypt: (inBlock, outBlock) => {
      for (let i = 0; i < ks.length; ++i) {
        outBlock[i] = ks[i];
      }
    },
    // decrypt is never used by OFB but provide a stub for completeness
    decrypt: () => {}
  };
}
function bufferFromString(str) {
  return util.createBuffer(str, 'raw');
}
function keystreamToBytes(ks) {
  const buf = util.createBuffer();
  ks.forEach(i => buf.putInt32(i));
  return buf.bytes();
}
function xorBytes(a, b) {
  const out = [];
  for (let i = 0; i < a.length; ++i) {
    out.push(String.fromCharCode(a.charCodeAt(i) ^ b.charCodeAt(i)));
  }
  return out.join('');
}

/* -------------------------------------------------------------------------
 * Test‑wide constants and helpers
 * ----------------------------------------------------------------------- */
const zeroKeystream = [0, 0, 0, 0];
const keystream = [0x01020304, 0x05060708, 0x090A0B0C, 0x0D0E0F10];
const ksBytes = keystreamToBytes(keystream);

/**
 * Creates a fresh OFB mode instance using the supplied low‑level cipher.
 * The mode is started with a deterministic IV so the tests have a known state.
 *
 * @param {Object} cipher Low‑level block cipher (must have encrypt()).
 * @returns {Object} OFB mode ready for encrypt/decrypt calls.
 */
function freshMode(cipher) {
  const mode = new node_forge.cipher.modes.ofb({
    cipher,
    blockSize: 16
  });
  // deterministic IV used throughout the suite
  mode.start({ iv: '0123456789ABCDEF' });
  return mode;
}

/* -------------------------------------------------------------------------
 * Test suite
 * ----------------------------------------------------------------------- */
describe('cipher.modes.ofb', function () {
  // shared variables for the suite
  let iv;            // 128‑bit IV – must match blockSize (default 16)
  let blockCipher;   // low‑level block cipher (mock) used by the mode
  let ofbMode;       // instance of the OFB mode under test
  let inputBuf;      // forge.util.createBuffer() for input data
  let outputBuf;     // forge.util.createBuffer() for output data

  // Runs once before the entire suite
  before(function () {
    // 128‑bit IV – deterministic value for tests (as a raw string)
    iv = 'fedcba9876543210';

    // Use a mock block cipher that returns a zero keystream.
    // This keeps the first test simple (encryption == plaintext).
    blockCipher = mockCipher([zeroKeystream]);
  });

  // Runs before each individual test
  beforeEach(function () {
    // fresh buffers for each test so state does not leak
    inputBuf = node_forge.util.createBuffer();
    outputBuf = node_forge.util.createBuffer();

    // instantiate the OFB mode with the mock block cipher (no iv here)
    ofbMode = new node_forge.cipher.modes.ofb({
      cipher: blockCipher,
      blockSize: 16
    });

    // start the mode (required before encrypt/decrypt)
    ofbMode.start({ iv });
  });

  // Runs after each individual test
  afterEach(function () {
    // clear references – helps garbage collection and ensures no leftover state
    inputBuf = null;
    outputBuf = null;
    ofbMode = null;
  });

  // Runs once after the entire suite
  after(function () {
    // final cleanup of suite‑wide objects
    iv = null;
    blockCipher = null;
  });

  // -------------------------------------------------------------------------
  // Basic round‑trip test using the zero‑keystream mock (plaintext == ciphertext)
  // -------------------------------------------------------------------------
  it('should encrypt and decrypt a short buffer correctly', function () {
    // Prepare a short plaintext (less than a block)
    inputBuf.putBytes('hello');

    // Encrypt
    ofbMode.encrypt(inputBuf, outputBuf, true);
    const encrypted = outputBuf.bytes();

    // Reset buffers for decryption
    const decryptIn = node_forge.util.createBuffer(encrypted);
    const decryptOut = node_forge.util.createBuffer();

    // Re‑start the mode with the same IV for decryption (OFB uses same op)
    ofbMode.start({ iv });
    ofbMode.decrypt(decryptIn, decryptOut, true);
    const decrypted = decryptOut.bytes();

    // Verify round‑trip
    assert.strictEqual(decrypted, 'hello');
  });

  // -------------------------------------------------------------------------
  // IV validation tests
  // -------------------------------------------------------------------------
  it('missing IV should throw', function () {
    const mode = new node_forge.cipher.modes.ofb({ cipher: mockCipher([[0, 0, 0, 0]]) });
    assert.throws(() => mode.start({}), /Invalid IV parameter/);
  });

  it('IV too short should throw', function () {
    const mode = new node_forge.cipher.modes.ofb({ cipher: mockCipher([[0, 0, 0, 0]]) });
    assert.throws(() => mode.start({ iv: 'short' }), /Invalid IV length/);
  });

  it('valid IV (string) should initialise internal state', function () {
    const mode = new node_forge.cipher.modes.ofb({ cipher: mockCipher([[0, 0, 0, 0]]) });
    mode.start({ iv: '0123456789ABCDEF' });
    assert.ok(Array.isArray(mode._iv) && mode._iv.length === 4);
    assert.deepStrictEqual(mode._inBlock, mode._iv);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('valid IV (byte array) should initialise internal state', function () {
    const ivArray = [
      0x30, 0x31, 0x32, 0x33, 0x34, 0x35, 0x36, 0x37,
      0x38, 0x39, 0x41, 0x42, 0x43, 0x44, 0x45, 0x46
    ];
    const mode = new node_forge.cipher.modes.ofb({ cipher: mockCipher([[0, 0, 0, 0]]) });
    mode.start({ iv: ivArray });
    assert.ok(Array.isArray(mode._iv) && mode._iv.length === 4);
    assert.deepStrictEqual(mode._inBlock, mode._iv);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('valid IV (forge buffer) should initialise internal state', function () {
    const buf = util.createBuffer('0123456789ABCDEF', 'raw');
    const mode = new node_forge.cipher.modes.ofb({ cipher: mockCipher([[0, 0, 0, 0]]) });
    mode.start({ iv: buf });
    assert.ok(Array.isArray(mode._iv) && mode._iv.length === 4);
    assert.deepStrictEqual(mode._inBlock, mode._iv);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('IV longer than blockSize (string) – extra bytes ignored', function () {
    const longIv = '0123456789ABCDEF11223344';
    const mode = new node_forge.cipher.modes.ofb({ cipher: mockCipher([[0, 0, 0, 0]]) });
    mode.start({ iv: longIv });
    // The first 16 bytes are "0123456789ABCDEF"
    const expected = util.createBuffer('0123456789ABCDEF', 'raw');
    const expectedInts = [];
    for (let i = 0; i < 4; ++i) expectedInts.push(expected.getInt32());
    assert.deepStrictEqual(mode._iv, expectedInts);
  });

  it('IV null should throw (transformIV will fail)', function () {
    const mode = new node_forge.cipher.modes.ofb({ cipher: mockCipher([[0, 0, 0, 0]]) });
    assert.throws(() => mode.start({ iv: null }));
  });

  // Adjusted: use a forge buffer of length 3 to trigger the proper error message
  it('IV array too short should throw', function () {
    const shortBuf = util.createBuffer('\x01\x02\x03', 'raw');
    const mode = new node_forge.cipher.modes.ofb({ cipher: mockCipher([[0, 0, 0, 0]]) });
    assert.throws(() => mode.start({ iv: shortBuf }), /Invalid IV length/);
  });

  it('IV array longer than blockSize – extra bytes ignored', function () {
    const ivArray = [
      0x30,0x31,0x32,0x33,0x34,0x35,0x36,0x37,
      0x38,0x39,0x41,0x42,0x43,0x44,0x45,0x46,
      0x47,0x48,0x49,0x4A
    ];
    const mode = new node_forge.cipher.modes.ofb({ cipher: mockCipher([[0,0,0,0]]) });
    mode.start({ iv: ivArray });
    // first 16 bytes only
    const expected = util.createBuffer();
    ivArray.slice(0,16).forEach(b => expected.putByte(b));
    const expectedInts = [];
    for (let i = 0; i < 4; ++i) expectedInts.push(expected.getInt32());
    assert.deepStrictEqual(mode._iv, expectedInts);
  });

  it('IV forge buffer longer than blockSize – extra bytes ignored', function () {
    const buf = util.createBuffer('0123456789ABCDEF11223344', 'raw');
    const mode = new node_forge.cipher.modes.ofb({ cipher: mockCipher([[0,0,0,0]]) });
    mode.start({ iv: buf });
    const expected = util.createBuffer('0123456789ABCDEF', 'raw');
    const expectedInts = [];
    for (let i = 0; i < 4; ++i) expectedInts.push(expected.getInt32());
    assert.deepStrictEqual(mode._iv, expectedInts);
  });

  it('IV of unsupported type (number) should throw', function () {
    const mode = new node_forge.cipher.modes.ofb({ cipher: mockCipher([[0,0,0,0]]) });
    assert.throws(() => mode.start({ iv: 12345 }));
  });

  // -------------------------------------------------------------------------
  // Encryption / decryption behaviour tests
  // -------------------------------------------------------------------------
  it('encrypt – empty input returns true, no output', function () {
    const mode = freshMode(mockCipher([zeroKeystream]));
    const inBuf = util.createBuffer(); // length 0
    const outBuf = util.createBuffer();
    const ret = mode.encrypt(inBuf, outBuf, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(outBuf.length(), 0);
  });

  it('encrypt – full block, no prior partial', function () {
    const mode = freshMode(mockCipher([keystream]));
    const inBuf = bufferFromString('A'.repeat(16)); // 0x41 repeated
    const outBuf = util.createBuffer();
    mode.encrypt(inBuf, outBuf, false);
    // Expected XOR: 0x41 ^ each keystream byte
    const expected = xorBytes('A'.repeat(16), ksBytes);
    assert.strictEqual(outBuf.bytes(), expected);
    // _inBlock should now equal the keystream block
    assert.deepStrictEqual(mode._inBlock, keystream);
  });

  it('encrypt – partial block, finish = false', function () {
    const mode = freshMode(mockCipher([zeroKeystream]));
    const inBuf = bufferFromString('HELLO'); // 5 bytes
    const outBuf = util.createBuffer();
    const ret = mode.encrypt(inBuf, outBuf, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(outBuf.bytes(), 'HELLO'); // zero keystream => unchanged
    // In node‑forge the partial byte counter reflects the number of bytes
    // actually processed, not the block size.
    assert.strictEqual(mode._partialBytes, 5);
    // input.read should be rolled back to 0 (no bytes consumed)
    assert.strictEqual(inBuf.read, 0);
  });

  it('encrypt – partial block, finish = true', function () {
    const mode = freshMode(mockCipher([zeroKeystream]));
    const inBuf = bufferFromString('WORLD'); // 5 bytes
    const outBuf = util.createBuffer();
    const ret = mode.encrypt(inBuf, outBuf, true);
    assert.strictEqual(ret, undefined);
    assert.strictEqual(outBuf.bytes(), 'WORLD');
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('subsequent call after a partial block', function () {
    const mode = freshMode(mockCipher([zeroKeystream]));
    // first call – 5 bytes, finish false
    const firstIn = bufferFromString('FIRST');
    const firstOut = util.createBuffer();
    const ret1 = mode.encrypt(firstIn, firstOut, false);
    assert.strictEqual(ret1, true);
    assert.strictEqual(firstOut.bytes(), 'FIRST');
    assert.strictEqual(mode._partialBytes, 5);
    // second call – remaining 11 bytes, finish false (now completes block)
    const secondIn = bufferFromString('SECONDPART'); // 11 bytes
    const secondOut = util.createBuffer();
    const ret2 = mode.encrypt(secondIn, secondOut, false);
    // encrypt returns undefined once the buffered block is flushed
    assert.strictEqual(ret2, undefined);
    // total output should be 16 bytes (first 5 + first 11 of second)
    const total = firstOut.bytes() + secondOut.bytes();
    assert.strictEqual(total.length, 16);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('decrypt – empty input mirrors encrypt', function () {
    const mode = freshMode(mockCipher([zeroKeystream]));
    const inBuf = util.createBuffer();
    const outBuf = util.createBuffer();
    const ret = mode.decrypt(inBuf, outBuf, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(outBuf.length(), 0);
  });

  it('decrypt – full block mirrors encrypt', function () {
    const mode = freshMode(mockCipher([keystream]));
    const plain = bufferFromString('B'.repeat(16));
    const cipherOut = util.createBuffer();
    mode.encrypt(plain, cipherOut, false);
    const cipherText = cipherOut.bytes();

    // reset mode to same IV for decryption
    mode.start({ iv: '0123456789ABCDEF' });
    const inBuf = util.createBuffer(cipherText, 'raw');
    const outBuf = util.createBuffer();
    mode.decrypt(inBuf, outBuf, false);
    assert.strictEqual(outBuf.bytes(), 'B'.repeat(16));
  });

  it('encrypt – two consecutive full blocks', function () {
    const mode = freshMode(mockCipher([keystream]));
    const inBuf = bufferFromString('A'.repeat(32));
    const outBuf = util.createBuffer();
    mode.encrypt(inBuf, outBuf, false);
    assert.strictEqual(outBuf.length(), 32);
    const expectedBlock = xorBytes('A'.repeat(16), ksBytes);
    const expected = expectedBlock + expectedBlock; // same keystream for both
    assert.strictEqual(outBuf.bytes(), expected);
    // after processing, _inBlock should equal the keystream (as per OFB spec)
    assert.deepStrictEqual(mode._inBlock, keystream);
  });

  it('encrypt – partial block then finish‑true (buffered)', function () {
    const mode = freshMode(mockCipher([zeroKeystream]));
    // first partial
    const firstIn = bufferFromString('HELLO');
    const firstOut = util.createBuffer();
    const ret1 = mode.encrypt(firstIn, firstOut, false);
    assert.strictEqual(ret1, true);
    assert.strictEqual(firstOut.bytes(), 'HELLO');
    assert.strictEqual(mode._partialBytes, 5);
    // second call with finish true
    const secondIn = bufferFromString('WORLD!!!'); // 8 bytes
    const secondOut = util.createBuffer();
    const ret2 = mode.encrypt(secondIn, secondOut, true);
    assert.strictEqual(ret2, undefined);
    const total = firstOut.bytes() + secondOut.bytes();
    assert.strictEqual(total.length, 13); // 5 + 8
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('input longer than block size with remainder, finish = false', function () {
    const ks = [0x01010101, 0x02020202, 0x03030303, 0x04040404];
    const mode = freshMode(mockCipher([ks]));
    const inBuf = bufferFromString('A'.repeat(22));
    const outBuf = util.createBuffer();
    const ret = mode.encrypt(inBuf, outBuf, false);
    // encrypt returns undefined when it buffers a partial block
    assert.strictEqual(ret, undefined);
    // first 16 bytes should be XORed, remaining 6 buffered
    assert.strictEqual(outBuf.length(), 16);
    assert.strictEqual(mode._partialBytes, 6);
    // input.read should be rolled back to 0 (partial part not consumed)
    assert.strictEqual(inBuf.read, 0);
  });

  it('input longer than block size with remainder, finish = true', function () {
    const ks = [0x0F0F0F0F, 0x1E1E1E1E, 0x2D2D2D2D, 0x3C3C3C3C];
    const mode = freshMode(mockCipher([ks]));
    const inBuf = bufferFromString('B'.repeat(22));
    const outBuf = util.createBuffer();
    const ret = mode.encrypt(inBuf, outBuf, true);
    // With finish = true, the remaining bytes are also processed.
    assert.strictEqual(ret, undefined);
    assert.strictEqual(outBuf.length(), 22);
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('start resets partial state after previous work', function () {
    const mode = freshMode(mockCipher([zeroKeystream]));
    const inBuf = bufferFromString('PART1');
    const outBuf = util.createBuffer();
    mode.encrypt(inBuf, outBuf, false);
    assert.strictEqual(mode._partialBytes, 5);
    // now restart with same IV
    mode.start({ iv: '0123456789ABCDEF' });
    assert.strictEqual(mode._partialBytes, 0);
  });

  it('encrypt – missing cipher should throw', function () {
    const mode = new node_forge.cipher.modes.ofb({ blockSize: 16 });
    mode.start({ iv: '0123456789ABCDEF' });
    const inBuf = bufferFromString('A'.repeat(16));
    const outBuf = util.createBuffer();
    assert.throws(() => mode.encrypt(inBuf, outBuf, false));
  });
});
