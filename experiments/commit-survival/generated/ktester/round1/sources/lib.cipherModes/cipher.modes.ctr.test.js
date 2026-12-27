const assert = require('assert');
const node_forge = require('node-forge');
const util = node_forge.util;

describe('cipher.modes.ctr', function () {
  let mockCipher;
  let ctrMode;
  const blockSize = 16; // default block size for CTR

  // Helper to create a zero‑filled IV buffer of the required size
  function createZeroIV() {
    const buf = util.createBuffer();
    for (let i = 0; i < blockSize; ++i) {
      buf.putByte(0);
    }
    // reset read pointer so that transformIV can consume it
    buf.read = 0;
    return buf;
  }

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // Simple mock cipher: encrypt() writes a block of zeros to outBlock
    mockCipher = {
      encrypt: function (inBlock, outBlock) {
        for (let i = 0; i < inBlock.length; ++i) {
          outBlock[i] = 0;
        }
      },
      // decrypt is not used by CTR (encrypt is used for both directions)
      decrypt: function () {}
    };

    // Instantiate the CTR mode with the mock cipher
    ctrMode = new node_forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: blockSize
    });

    // Initialise the mode with a zero IV
    ctrMode.start({ iv: createZeroIV() });
  });

  afterEach(function () {
    // Reset references
    mockCipher = null;
    ctrMode = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should encrypt data by XOR‑ing with a zero keystream (output equals input)', function () {
    const plaintext = util.createBuffer('Hello, CTR mode!'); // 16+ bytes
    const output = util.createBuffer();

    // Encrypt the whole buffer in one call; finish = true
    ctrMode.encrypt(plaintext, output, true);

    // The mock cipher produces a keystream of all zeros,
    // therefore ciphertext should be identical to plaintext.
    assert.strictEqual(output.bytes(), 'Hello, CTR mode!');
  });

  it('should increment the counter after each block encryption', function () {
    // Capture the counter before encryption
    const counterBefore = ctrMode._inBlock.slice(0);

    // Encrypt a single full block (16 bytes)
    const block = util.createBuffer('1234567890abcdef'); // exactly 16 bytes
    const out = util.createBuffer();
    ctrMode.encrypt(block, out, true);

    // Counter after encryption should be incremented by 1 (mod 2^32)
    const counterAfter = ctrMode._inBlock;
    const expected = counterBefore.slice(0);
    // increment last 32‑bit word manually for comparison
    expected[expected.length - 1] = (expected[expected.length - 1] + 1) & 0xffffffff;

    assert.deepStrictEqual(counterAfter, expected);
  });

    it('CTR.start – missing IV should throw "Invalid IV parameter."', function () {
        const mode = new node_forge.cipher.modes.ctr({
          cipher: mockCipher,
          blockSize: blockSize
        });
        assert.throws(() => {
          mode.start({});
        }, /Invalid IV parameter\./);
      });

    it('CTR.start – valid IV (string) should initialise _inBlock correctly', function () {
        const mode = new node_forge.cipher.modes.ctr({
          cipher: mockCipher,
          blockSize: blockSize
        });
        mode.start({ iv: 'abcdefghijklmnop' }); // 16‑byte string
    
        // Expected Uint32 values (big‑endian) derived from the string
        const expected = [
          0x61626364, // 'a','b','c','d'
          0x65666768, // 'e','f','g','h'
          0x696a6b6c, // 'i','j','k','l'
          0x6d6e6f70  // 'm','n','o','p'
        ];
        assert.deepStrictEqual(mode._inBlock, expected);
      });

    it('CTR.encrypt – empty input should return true and leave state untouched', function () {
        const mode = new node_forge.cipher.modes.ctr({
          cipher: mockCipher,
          blockSize: blockSize
        });
        mode.start({ iv: createZeroIV() });
    
        const input = util.createBuffer('');
        const output = util.createBuffer();
        const counterBefore = mode._inBlock.slice(0);
        const ret = mode.encrypt(input, output, false);
    
        assert.strictEqual(ret, true);
        assert.strictEqual(output.length(), 0);
        assert.strictEqual(mode._partialBytes, 0);
        assert.deepStrictEqual(mode._inBlock, counterBefore);
      });

    it('CTR.encrypt – full block (no prior partial) should XOR and increment counter', function () {
        const mode = new node_forge.cipher.modes.ctr({
          cipher: mockCipher,
          blockSize: blockSize
        });
        mode.start({ iv: createZeroIV() });
    
        const input = util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0A\x0B\x0C\x0D\x0E\x0F\x10');
        const output = util.createBuffer();
        const counterBefore = mode._inBlock.slice(0);
    
        mode.encrypt(input, output, false);
    
        // Keystream is all zeros → ciphertext equals plaintext
        assert.strictEqual(output.bytes(), '\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0A\x0B\x0C\x0D\x0E\x0F\x10');
        assert.strictEqual(mode._partialBytes, 0);
        // counter incremented by 1
        const expected = counterBefore.slice(0);
        expected[expected.length - 1] = (expected[expected.length - 1] + 1) & 0xffffffff;
        assert.deepStrictEqual(mode._inBlock, expected);
      });

    it('CTR.encrypt – partial block, finish = false should buffer and not increment counter', function () {
        const mode = new node_forge.cipher.modes.ctr({
          cipher: mockCipher,
          blockSize: blockSize
        });
        mode.start({ iv: createZeroIV() });
    
        const input = util.createBuffer('\xAA\xBB\xCC\xDD\xEE\xFF\x00\x11'); // 8 bytes
        const output = util.createBuffer();
    
        const ret = mode.encrypt(input, output, false);
    
        // Function returns true early
        assert.strictEqual(ret, true);
        // Output should be the XOR of input with zero keystream → identical
        assert.strictEqual(output.bytes(), '\xAA\xBB\xCC\xDD\xEE\xFF\x00\x11');
        // 8 bytes buffered
        assert.strictEqual(mode._partialBytes, 8);
        // Counter must stay unchanged
        assert.deepStrictEqual(mode._inBlock, [0, 0, 0, 0]);
      });

    it('CTR.encrypt – partial block, finish = true should output and increment counter', function () {
        const mode = new node_forge.cipher.modes.ctr({
          cipher: mockCipher,
          blockSize: blockSize
        });
        mode.start({ iv: createZeroIV() });
    
        const input = util.createBuffer('\xAA\xBB\xCC\xDD\xEE\xFF\x00\x11'); // 8 bytes
        const output = util.createBuffer();
    
        mode.encrypt(input, output, true);
    
        // Output equals input (zero keystream)
        assert.strictEqual(output.bytes(), '\xAA\xBB\xCC\xDD\xEE\xFF\x00\x11');
        // Partial state cleared
        assert.strictEqual(mode._partialBytes, 0);
        // Counter incremented by 1
        const expected = [0, 0, 0, 1];
        assert.deepStrictEqual(mode._inBlock, expected);
      });

    it('CTR.decrypt – full block should mirror encrypt behavior', function () {
        const mode = new node_forge.cipher.modes.ctr({
          cipher: mockCipher,
          blockSize: blockSize
        });
        mode.start({ iv: createZeroIV() });
    
        const input = util.createBuffer('\x55\x66\x77\x88\x99\xAA\xBB\xCC\xDD\xEE\xFF\x00\x11\x22\x33\x44');
        const output = util.createBuffer();
        const counterBefore = mode._inBlock.slice(0);
    
        mode.decrypt(input, output, false);
    
        // Since keystream is zeros, output equals input
        assert.strictEqual(output.bytes(), '\x55\x66\x77\x88\x99\xAA\xBB\xCC\xDD\xEE\xFF\x00\x11\x22\x33\x44');
        assert.strictEqual(mode._partialBytes, 0);
        // Counter incremented
        const expected = counterBefore.slice(0);
        expected[expected.length - 1] = (expected[expected.length - 1] + 1) & 0xffffffff;
        assert.deepStrictEqual(mode._inBlock, expected);
      });

    it('CTR.start – IV too short should throw an error containing "Invalid IV length"', function () {
        const mode = new node_forge.cipher.modes.ctr({
          cipher: mockCipher,
          blockSize: blockSize
        });
        assert.throws(() => {
          mode.start({ iv: 'short' });
        }, /Invalid IV length/);
      });

    it('CTR.start – IV array with length <= 4 should throw a TypeError (iv.length is not a function)', function () {
        const mode = new node_forge.cipher.modes.ctr({
          cipher: mockCipher,
          blockSize: blockSize
        });
        assert.throws(() => {
          mode.start({ iv: [0x00, 0x01, 0x02, 0x03] });
        }, /iv\.length is not a function|TypeError/);
      });

    it('CTR.encrypt – called without prior start should throw a TypeError', function () {
        const mode = new node_forge.cipher.modes.ctr({
          cipher: mockCipher,
          blockSize: blockSize
        });
        const input = util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0A\x0B\x0C\x0D\x0E\x0F\x10');
        const output = util.createBuffer();
    
        assert.throws(() => {
          mode.encrypt(input, output, false);
        }, /TypeError|undefined/);
      });

    it('CTR.decrypt – called without prior start should throw a TypeError', function () {
        const mode = new node_forge.cipher.modes.ctr({
          cipher: mockCipher,
          blockSize: blockSize
        });
        const input = util.createBuffer('\x55\x66\x77\x88\x99\xAA\xBB\xCC\xDD\xEE\xFF\x00\x11\x22\x33\x44');
        const output = util.createBuffer();
    
        assert.throws(() => {
          mode.decrypt(input, output, false);
        }, /TypeError|undefined/);
      });
});
