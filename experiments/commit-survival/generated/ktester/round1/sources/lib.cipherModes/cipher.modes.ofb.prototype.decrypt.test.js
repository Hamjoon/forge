const assert = require('assert');
const node_forge = require('node-forge');

const modes = node_forge.cipher.modes;
function createMockCipher(keystream) {
  return {
    encrypt: function (inBlock, outBlock) {
      // copy the supplied keystream into outBlock
      for (let i = 0; i < keystream.length; ++i) {
        outBlock[i] = keystream[i] >>> 0;
      }
    },
    decrypt: function (inBlock, outBlock) {
      // not used by OFB, but provide a stub for completeness
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };
}
function createAddCipher(delta) {
  return {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = (inBlock[i] + delta) >>> 0;
      }
    },
    decrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };
}
const zeroIv = node_forge.util.createBuffer(new Array(16).fill(0));

describe('cipher.modes.ofb.prototype.decrypt', function () {
  // variables that will be (re)created for each test
  let mode;
  let mockCipher;
  const blockSize = 16;
  const ivString = '1234567890abcdef'; // exactly 16 bytes

  before(function () {
    // No one‑time global initialization required.
  });

  beforeEach(function () {
    // -----------------------------------------------------------------
    // Mock block cipher
    // -----------------------------------------------------------------
    // OFB only uses the cipher's encrypt method.  For the purpose of the
    // test we provide a very simple cipher that copies the input block to
    // the output block (identity operation).  This makes the keystream
    // equal to the IV for every block, which is easy to reason about.
    mockCipher = {
      encrypt: function (inBlock, outBlock) {
        for (let i = 0; i < inBlock.length; ++i) {
          outBlock[i] = inBlock[i];
        }
      },
      // decrypt is not used by OFB but is supplied for completeness.
      decrypt: function (inBlock, outBlock) {
        for (let i = 0; i < inBlock.length; ++i) {
          outBlock[i] = inBlock[i];
        }
      }
    };

    // -----------------------------------------------------------------
    // Create an OFB mode instance and initialise it with a known IV.
    // -----------------------------------------------------------------
    mode = new node_forge.cipher.modes.ofb({
      cipher: mockCipher,
      blockSize: blockSize
    });

    // `start` expects the IV to be a string, Buffer or Uint8Array.
    mode.start({ iv: ivString });
  });

  afterEach(function () {
    // Release references so that each test gets a clean slate.
    mode = null;
    mockCipher = null;
  });

  after(function () {
    // No global teardown required.
  });

  // -----------------------------------------------------------------
  // Example test: decrypt should recover the original plaintext when
  // the same IV and mock cipher are used for encryption and decryption.
  // -----------------------------------------------------------------
  it('should correctly decrypt data encrypted with OFB (identity cipher)', function () {
    // plaintext – 16 bytes (one block)
    const plain = node_forge.util.createBuffer('HelloWorld123456');

    // buffers that will hold the ciphertext and the recovered plaintext
    const cipherText = node_forge.util.createBuffer();
    const recovered = node_forge.util.createBuffer();

    // -----------------------------------------------------------------
    // Encrypt using the OFB mode (encrypt and decrypt are the same
    // function for OFB, but we call encrypt here for clarity).
    // -----------------------------------------------------------------
    mode.encrypt(plain.clone(), cipherText, true);

    // Re‑initialise the mode with the same IV before decryption.
    mode.start({ iv: ivString });

    // -----------------------------------------------------------------
    // Decrypt – this actually calls the same implementation as encrypt.
    // -----------------------------------------------------------------
    mode.decrypt(cipherText.clone(), recovered, true);

    // Verify that the recovered data matches the original plaintext.
    assert.strictEqual(recovered.getBytes(), 'HelloWorld123456');
  });

    it('should return true for empty input and leave output unchanged', function () {
          const input = node_forge.util.createBuffer('');
          const output = node_forge.util.createBuffer('');
          const ret = mode.decrypt(input, output, false);
          assert.strictEqual(ret, true);
          assert.strictEqual(output.length(), 0);
        });

    it('should correctly process a full‑block input', function () {
          const input = node_forge.util.createBuffer('0102030405060708090A0B0C0D0E0F10', 'hex');
          const output = node_forge.util.createBuffer();
          const expected = node_forge.util.createBuffer('101312152724252A3A39383F494A4B54', 'hex');
    
          const ret = mode.decrypt(input, output, false);
          // encrypt/decrypt does not return a value for full blocks
          assert.strictEqual(ret, undefined);
          assert.deepStrictEqual(output, expected);
        });

    it('should handle partial‑block input with finish === false', function () {
          const input = node_forge.util.createBuffer('0102030405060708', 'hex'); // 8 bytes
          const output = node_forge.util.createBuffer();
          const expected = node_forge.util.createBuffer('1111111122222222', 'hex');
    
          const ret = mode.decrypt(input, output, false);
          assert.strictEqual(ret, true);
          assert.deepStrictEqual(output, expected);
        });

    it('should handle partial‑block input with finish === true', function () {
          const input = node_forge.util.createBuffer('0102030405060708', 'hex'); // 8 bytes
          const output = node_forge.util.createBuffer();
          const expected = node_forge.util.createBuffer('11111111222222223333333344444444', 'hex');
    
          const ret = mode.decrypt(input, output, true);
          assert.strictEqual(ret, undefined);
          assert.deepStrictEqual(output, expected);
        });

    it('should update internal _inBlock between calls', function () {
          // First call – input block 0x01..0x10
          const firstIn = node_forge.util.createBuffer('0102030405060708090A0B0C0D0E0F10', 'hex');
          const firstOut = node_forge.util.createBuffer();
          mode.decrypt(firstIn, firstOut, false);
          const expectedFirst = node_forge.util.createBuffer('101312152724252A3A39383F494A4B54', 'hex');
          assert.deepStrictEqual(firstOut, expectedFirst);
    
          // Second call – input block of all 0x11 bytes
          const secondIn = node_forge.util.createBuffer('11111111111111111111111111111111', 'hex');
          const secondOut = node_forge.util.createBuffer();
          mode.decrypt(secondIn, secondOut, false);
          const expectedSecond = node_forge.util.createBuffer('33333333333333333333333333333333', 'hex');
          assert.deepStrictEqual(secondOut, expectedSecond);
        });

    it('should correctly combine partial blocks', function () {
          // First partial (8 bytes, finish false)
          const firstIn = node_forge.util.createBuffer('0102030405060708', 'hex');
          const firstOut = node_forge.util.createBuffer();
          mode.decrypt(firstIn, firstOut, false);
          const expectedFirst = node_forge.util.createBuffer('10131215', 'hex');
          assert.deepStrictEqual(firstOut, expectedFirst);
    
          // Second partial (remaining 8 bytes, finish true)
          const secondIn = node_forge.util.createBuffer('090A0B0C0D0E0F10', 'hex');
          const secondOut = node_forge.util.createBuffer();
          mode.decrypt(secondIn, secondOut, true);
          const expectedSecond = node_forge.util.createBuffer('2724252A3A39383F494A4B54', 'hex');
          assert.deepStrictEqual(secondOut, expectedSecond);
        });

    it('should throw when IV is missing', function () {
          const mode = new modes.ofb({ cipher: { encrypt: function () {} } });
          assert.throws(() => mode.start({}), /Invalid IV parameter/);
        });

    it('should throw when IV length is less than blockSize', function () {
          const mode = new modes.ofb({ cipher: { encrypt: function () {} } });
          const shortIv = node_forge.util.createBuffer('00112233', 'raw'); // 4 bytes
          assert.throws(() => mode.start({ iv: shortIv }), /Invalid IV length/);
        });

    it('should propagate an error when start() was not called', function () {
          const mode = new modes.ofb({ cipher: { encrypt: function () {} } });
          const input = node_forge.util.createBuffer('0102030405060708', 'hex');
          const output = node_forge.util.createBuffer();
          assert.throws(() => mode.decrypt(input, output, false), /Invalid state/);
        });

    it('should let cipher.encrypt errors bubble up', function () {
          const badCipher = {
            encrypt: function () {
              throw new Error('cipher encrypt error');
            }
          };
          const mode = new modes.ofb({ cipher: badCipher });
          mode.start({ iv: zeroIv });
          const input = node_forge.util.createBuffer('0102030405060708090A0B0C0D0E0F10', 'hex');
          const output = node_forge.util.createBuffer();
          assert.throws(() => mode.decrypt(input, output, false), /cipher encrypt error/);
        });

    it('should throw a TypeError because iv.length is not a function', function () {
          const mode = new modes.ofb({ cipher: { encrypt: function () {} } });
          assert.throws(() => mode.start({ iv: [0, 1, 2, 3] } ), /iv\.length is not a function/);
        });
});
