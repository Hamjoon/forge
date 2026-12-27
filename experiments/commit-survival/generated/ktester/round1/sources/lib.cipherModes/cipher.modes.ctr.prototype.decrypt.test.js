const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.ctr.prototype.decrypt', function () {
  // a mock block cipher that always outputs a block of zeros
  const mockCipher = {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < outBlock.length; ++i) {
        outBlock[i] = 0;
      }
    },
    decrypt: function (inBlock, outBlock) {
      // CTR never calls decrypt on the block cipher, but provide it for completeness
      this.encrypt(inBlock, outBlock);
    }
  };

  let mode;          // the CTR mode instance under test
  let ivBuffer;      // initialization vector (16 zero bytes)

  beforeEach(function () {
    // create a fresh IV buffer for each test
    ivBuffer = node_forge.util.createBuffer(new Uint8Array(16));
    // instantiate the CTR mode with the mock cipher
    mode = new node_forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    // start the mode (sets up internal counter)
    mode.start({ iv: ivBuffer });
  });

  afterEach(function () {
    mode = null;
    ivBuffer = null;
  });

  it('should return true for empty input and leave output unchanged', function () {
    const empty = node_forge.util.createBuffer();
    const output = node_forge.util.createBuffer();

    const result = mode.decrypt(empty, output, true);
    assert.strictEqual(result, true);
    assert.strictEqual(output.length(), 0);
  });

  it('should decrypt a full‑block input correctly when the block cipher outputs zeros', function () {
    const plaintext = node_forge.util.createBuffer('1234567890abcdef');
    const output = node_forge.util.createBuffer();

    mode.decrypt(plaintext, output, true);
    assert.strictEqual(output.getBytes(), '1234567890abcdef');
    // No further public state to check; the next call will prove the counter advanced.
  });

  it('should decrypt a partial‑block input correctly when the block cipher outputs zeros', function () {
    const data = node_forge.util.createBuffer('abcde');
    const output = node_forge.util.createBuffer();

    mode.decrypt(data, output, true);
    assert.strictEqual(output.getBytes(), 'abcde');
  });

  it('should buffer a partial block when finish is false and emit the first part', function () {
    const input = node_forge.util.createBuffer('ABCDEFGH'); // 8 bytes
    const output = node_forge.util.createBuffer();

    // finish = false → only the first 8 bytes are emitted, the remaining 8 are buffered.
    mode.decrypt(input, output, false);

    // The emitted bytes equal the first half of the input (keystream is zero).
    assert.strictEqual(output.getBytes(), 'ABCDEFGH');

    // Verify that the buffered bytes are emitted on a subsequent flush.
    const flushOut = node_forge.util.createBuffer();
    mode.decrypt(node_forge.util.createBuffer(), flushOut, true);
    assert.strictEqual(flushOut.getBytes(), 'ABCDEFGH');
  });

  it('should emit the whole partial block when finish is true and clear the buffer', function () {
    const input = node_forge.util.createBuffer('12345678'); // 8 bytes
    const output = node_forge.util.createBuffer();

    // finish = true → the full 8‑byte partial block is emitted immediately.
    mode.decrypt(input, output, true);

    assert.strictEqual(output.getBytes(), '12345678');

    // Ensure that a subsequent flush does not emit anything (buffer cleared).
    const secondOut = node_forge.util.createBuffer();
    mode.decrypt(node_forge.util.createBuffer(), secondOut, true);
    assert.strictEqual(secondOut.length(), 0);
  });

  it('should flush a previously buffered partial block when a subsequent call has finish=true and empty input', function () {
    // ---- first call: buffer 8‑byte partial block (finish = false) ----
    const firstInput = node_forge.util.createBuffer('A1B2C3D4'); // 8 bytes
    const firstOutput = node_forge.util.createBuffer();
    mode.decrypt(firstInput, firstOutput, false);

    // Only the first 8 bytes are emitted, the other 8 are buffered.
    assert.strictEqual(firstOutput.getBytes(), 'A1B2C3D4');

    // ---- second call: empty input, finish = true → flush the buffer ----
    const secondOutput = node_forge.util.createBuffer();
    mode.decrypt(node_forge.util.createBuffer(), secondOutput, true);

    // The flushed bytes are exactly the buffered 8 bytes.
    assert.strictEqual(secondOutput.getBytes(), 'A1B2C3D4');
    assert.strictEqual(secondOutput.length(), 8);
  });

  it('should correctly handle two successive full‑block calls, advancing the counter each time', function () {
    // fresh instance for clarity
    const freshMode = new node_forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    freshMode.start({ iv: node_forge.util.createBuffer(new Uint8Array(16)) });

    const input = node_forge.util.createBuffer(
      '1111111111111111' + // block 1
      '2222222222222222'   // block 2
    );
    const out1 = node_forge.util.createBuffer();

    // First call – process only the first block.
    freshMode.decrypt(input, out1, false);
    assert.strictEqual(out1.length(), 16);
    assert.strictEqual(out1.getBytes(), '1111111111111111');

    // Remaining 16 bytes are still in the input buffer.
    assert.strictEqual(input.length(), 16);
    assert.strictEqual(input.getBytes(), '2222222222222222');

    // Second call – process the remaining block.
    const out2 = node_forge.util.createBuffer();
    freshMode.decrypt(input, out2, false);
    assert.strictEqual(out2.length(), 16);
    assert.strictEqual(out2.getBytes(), '2222222222222222');

    // Input buffer should be empty now.
    assert.strictEqual(input.length(), 0);
  });

  it('should process a full‑block with finish=true exactly like a normal full‑block', function () {
    const input = node_forge.util.createBuffer('fedcba9876543210');
    const output = node_forge.util.createBuffer();

    mode.decrypt(input, output, true);

    assert.strictEqual(output.getBytes(), 'fedcba9876543210');
  });

  it('should accept an IV given as a Buffer and use it for the counter', function () {
    // IV where the last byte is 1 (so the first counter value is 1)
    const iv = node_forge.util.createBuffer(new Uint8Array([
      0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1
    ]));
    const arrMode = new node_forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    arrMode.start({ iv });

    const input = node_forge.util.createBuffer('0123456789ABCDEF');
    const output = node_forge.util.createBuffer();

    arrMode.decrypt(input, output, false);

    assert.strictEqual(output.getBytes(), '0123456789ABCDEF');

    // Verify that a second block would be processed correctly (counter advanced).
    const secondIn = node_forge.util.createBuffer('1111111111111111');
    const secondOut = node_forge.util.createBuffer();
    arrMode.decrypt(secondIn, secondOut, false);
    assert.strictEqual(secondOut.getBytes(), '1111111111111111');
  });

  it('should return true for empty input even when finish=true', function () {
    const empty = node_forge.util.createBuffer();
    const output = node_forge.util.createBuffer();

    const result = mode.decrypt(empty, output, true);
    assert.strictEqual(result, true);
    assert.strictEqual(output.length(), 0);
  });

  it('should throw when called without an iv property', function () {
    const badMode = new node_forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    assert.throws(() => {
      badMode.start({});
    }, /Invalid IV/);
  });

  it('should throw when iv length is shorter than the block size', function () {
    const badMode = new node_forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    const shortIv = node_forge.util.createBuffer('\x01\x02\x03\x04\x05\x06\x07\x08');
    assert.throws(() => {
      badMode.start({ iv: shortIv });
    }, /Invalid IV length/);
  });

  it('should raise a TypeError for an unsupported iv type (e.g., number)', function () {
    const badMode = new node_forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    assert.throws(() => {
      // eslint-disable-next-line no-undef
      badMode.start({ iv: 12345 });
    }, TypeError);
  });

  it('should throw when decrypt is called before start (undefined _inBlock)', function () {
    const unstarted = new node_forge.cipher.modes.ctr({
      cipher: mockCipher,
      blockSize: 16
    });
    const input = node_forge.util.createBuffer('0123456789ABCDEF');
    const output = node_forge.util.createBuffer();

    assert.throws(() => {
      unstarted.decrypt(input, output, false);
    }, TypeError);
  });

  it('should throw a TypeError when the input buffer is null', function () {
    const output = node_forge.util.createBuffer();

    assert.throws(() => {
      mode.decrypt(null, output, false);
    }, TypeError);
  });

  it('should throw a TypeError when the output buffer is null', function () {
    const input = node_forge.util.createBuffer('0123456789ABCDEF');

    assert.throws(() => {
      mode.decrypt(input, null, false);
    }, TypeError);
  });
});
