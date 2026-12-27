const assert = require('assert');
const forge = require('node-forge');

describe('cipher.modes.cfb.prototype.encrypt', function () {
  // objects that will be reused across tests
  let dummyCipher;   // mimics a block cipher with encrypt/decrypt methods
  let mode;          // instance of CFB mode
  let ivBuffer;      // initialization vector as a forge buffer

  /**
   * Create a dummy block cipher that simply copies the input block to the
   * output block. This makes the CFB encryption output equal to the
   * plaintext XOR the IV (which we set to all‑zero bytes for easy verification).
   */
  function createDummyCipher(blockSize) {
    const ints = blockSize / 4;
    return {
      encrypt: function (inBlock, outBlock) {
        for (let i = 0; i < ints; ++i) {
          outBlock[i] = inBlock[i];
        }
      },
      decrypt: function (inBlock, outBlock) {
        // not used in these tests, but provide a stub for completeness
        for (let i = 0; i < ints; ++i) {
          outBlock[i] = inBlock[i];
        }
      }
    };
  }

  before(function () {
    // one‑time setup: create a dummy cipher for a 16‑byte (128‑bit) block
    dummyCipher = createDummyCipher(16);
    // an IV of 16 zero bytes – easy to reason about when XOR‑ing
    ivBuffer = forge.util.createBuffer();
    ivBuffer.putBytes('\x00'.repeat(16));
  });

  beforeEach(function () {
    // fresh CFB mode instance before each test
    mode = new forge.cipher.modes.cfb({
      cipher: dummyCipher,
      blockSize: 16
    });
    // start the mode with the zero IV
    mode.start({ iv: ivBuffer });
  });

  afterEach(function () {
    // clear references – not strictly required but keeps the environment clean
    mode = null;
  });

  after(function () {
    // final cleanup
    dummyCipher = null;
    ivBuffer = null;
  });

  it('should encrypt a full‑block input correctly (IV = 0 → output = plaintext)', function () {
    // prepare a 16‑byte plaintext buffer (full block)
    const plaintext = forge.util.createBuffer('HelloWorld123456'); // 16 bytes
    const output = forge.util.createBuffer();

    // perform encryption
    mode.encrypt(plaintext, output, true);

    // after encryption the input buffer should be exhausted
    assert.strictEqual(plaintext.length(), 0, 'All input bytes should be consumed');

    // output should contain exactly the original plaintext bytes
    assert.strictEqual(output.bytes(), 'HelloWorld123456');
  });

  it('should encrypt a partial‑block input correctly (IV = 0 → output = plaintext)', function () {
    const partial = forge.util.createBuffer('ABC'); // 3 bytes < blockSize
    const output = forge.util.createBuffer();

    mode.encrypt(partial, output, true);

    // input should be fully consumed
    assert.strictEqual(partial.length(), 0);
    // output should match the input bytes
    assert.strictEqual(output.bytes(), 'ABC');
  });

    it('should correctly chain two full blocks (second block XORed with first ciphertext)', function () {
        // First block (16 bytes)
        const block1 = forge.util.createBuffer('FirstBlock123456'); // 16 bytes
        // Second block (16 bytes)
        const block2 = forge.util.createBuffer('SecondBlock654321'); // 16 bytes
    
        const out1 = forge.util.createBuffer();
        const out2 = forge.util.createBuffer();
    
        // Encrypt first block
        mode.encrypt(block1, out1, true);
        // Encrypt second block using the same mode instance (stateful)
        mode.encrypt(block2, out2, true);
    
        // Expected ciphertexts:
        //   - first block = plaintext (IV = 0)
        //   - second block = plaintext2 XOR plaintext1 (because previous ciphertext = block1)
        const expectedFirst = 'FirstBlock123456';
        const expectedSecond = xorBuffers('SecondBlock654321', expectedFirst);
    
        assert.strictEqual(out1.bytes(), expectedFirst);
        assert.strictEqual(out2.bytes(), expectedSecond);
      });

    it('should return true and produce no output for zero‑length input', function () {
        const empty = forge.util.createBuffer(); // no data
        const output = forge.util.createBuffer();
    
        const ret = mode.encrypt(empty, output, true);
    
        assert.strictEqual(ret, true, 'Method should return true for empty input');
        assert.strictEqual(output.length(), 0, 'Output buffer must stay empty');
      });
});
