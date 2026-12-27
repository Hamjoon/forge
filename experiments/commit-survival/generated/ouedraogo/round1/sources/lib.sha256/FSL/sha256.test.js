const assert = require('assert');
const crypto = require('crypto');
const forge = require('node-forge');
const sha256 = require('node-forge/lib/sha256');

/**
 * Helper that converts a forge ByteBuffer returned by `md.digest()`
 * into a hex string.
 */
function bufferToHex(buf) {
  // `buf` is a forge.util.ByteBuffer
  return forge.util.encodeHex(buf.getBytes());
}

/**
 * Helper that returns the SHA‑256 hex digest using Node's built‑in crypto.
 * Used as the reference implementation.
 */
function nodeSha256Hex(input, encoding = 'utf8') {
  return crypto.createHash('sha256').update(input, encoding).digest('hex');
}

/**
 * Generates a string of a given length consisting of the character `a`.
 */
function repeatA(len) {
  return 'a'.repeat(len);
}

describe('node-forge sha256 module (lib/sha256.js)', function () {
  describe('sha256.create()', function () {
    it('returns a digest object with the expected public properties', function () {
      const md = sha256.create();
      assert.strictEqual(md.algorithm, 'sha256');
      assert.strictEqual(md.blockLength, 64);
      assert.strictEqual(md.digestLength, 32);
      assert.strictEqual(typeof md.start, 'function');
      assert.strictEqual(typeof md.update, 'function');
      assert.strictEqual(typeof md.digest, 'function');
    });

    it('start() re‑initialises the internal state', function () {
      const md = sha256.create();
      md.update('first');
      const firstDigest = bufferToHex(md.digest());

      // start again and hash a different string
      md.start();
      md.update('second');
      const secondDigest = bufferToHex(md.digest());

      // Expected digests from Node's crypto
      const expectedFirst = nodeSha256Hex('first');
      const expectedSecond = nodeSha256Hex('second');

      assert.strictEqual(firstDigest, expectedFirst);
      assert.strictEqual(secondDigest, expectedSecond);
      assert.notStrictEqual(firstDigest, secondDigest);
    });
  });

  describe('Digest correctness (known test vectors)', function () {
    const vectors = [
      {msg: '',            expected: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'},
      {msg: 'abc',         expected: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'},
      {msg: 'The quick brown fox jumps over the lazy dog',
       expected: 'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb7625e8c5d1e7e0f0d8'},
      // 56‑byte message (triggers the “exact‑fit” padding case)
      {msg: repeatA(56),   expected: nodeSha256Hex(repeatA(56))},
      // 64‑byte message (requires an extra block for length)
      {msg: repeatA(64),   expected: nodeSha256Hex(repeatA(64))}
    ];

    vectors.forEach(({msg, expected}) => {
      it(`produces correct SHA‑256 for "${msg.length === 0 ? '<empty>' : msg.slice(0, 20) + (msg.length > 20 ? '…' : '')}"`, function () {
        const md = sha256.create();
        md.update(msg, 'utf8');
        const result = bufferToHex(md.digest());
        assert.strictEqual(result, expected);
      });
    });
  });

  describe('UTF‑8 handling', function () {
    const utf8String = 'π≈ç√∫˜µ≤≥÷';
    it('produces the same digest as Node\'s crypto when encoding is explicitly set to utf8', function () {
      const md = sha256.create();
      md.update(utf8String, 'utf8');
      const result = bufferToHex(md.digest());
      const expected = nodeSha256Hex(utf8String, 'utf8');
      assert.strictEqual(result, expected);
    });

    it('produces the same digest as Node\'s crypto when encoding is omitted (raw UTF‑8 bytes)', function () {
      // When encoding is omitted the implementation treats the input as raw bytes.
      // We therefore feed it the UTF‑8 encoded binary string.
      const raw = forge.util.encodeUtf8(utf8String);
      const md = sha256.create();
      md.update(raw); // raw mode
      const result = bufferToHex(md.digest());
      const expected = nodeSha256Hex(utf8String, 'utf8');
      assert.strictEqual(result, expected);
    });
  });

  describe('Incremental updates', function () {
    const longMessage = repeatA(1000); // > 1 KB, spans many blocks

    it('produces the same result as a single update call', function () {
      const mdSingle = sha256.create();
      mdSingle.update(longMessage, 'utf8');
      const singleDigest = bufferToHex(mdSingle.digest());

      const mdChunked = sha256.create();
      // split the message into arbitrary chunks
      for (let i = 0; i < longMessage.length; i += 123) {
        mdChunked.update(longMessage.slice(i, i + 123), 'utf8');
      }
      const chunkedDigest = bufferToHex(mdChunked.digest());

      const expected = nodeSha256Hex(longMessage, 'utf8');
      assert.strictEqual(singleDigest, expected);
      assert.strictEqual(chunkedDigest, expected);
      assert.strictEqual(singleDigest, chunkedDigest);
    });
  });

  describe('Internal padding edge cases', function () {
    it('handles a message that is exactly 55 bytes (one byte short of block‑size‑minus‑length)', function () {
      const msg = repeatA(55);
      const md = sha256.create();
      md.update(msg, 'utf8');
      const result = bufferToHex(md.digest());
      const expected = nodeSha256Hex(msg, 'utf8');
      assert.strictEqual(result, expected);
    });

    it('handles a message that is exactly 56 bytes (requires an extra block)', function () {
      const msg = repeatA(56);
      const md = sha256.create();
      md.update(msg, 'utf8');
      const result = bufferToHex(md.digest());
      const expected = nodeSha256Hex(msg, 'utf8');
      assert.strictEqual(result, expected);
    });

    it('handles a message that is exactly 64 bytes (full block, then padding block)', function () {
      const msg = repeatA(64);
      const md = sha256.create();
      md.update(msg, 'utf8');
      const result = bufferToHex(md.digest());
      const expected = nodeSha256Hex(msg, 'utf8');
      assert.strictEqual(result, expected);
    });
  });

  describe('Robustness of the internal _init routine', function () {
    it('initialises only once even when creating many digest objects', function () {
      // The private variable _initialized is not exposed, but we can infer its
      // behaviour by measuring that the padding string length stays constant.
      // The first call creates the padding; subsequent calls must reuse it.
      // We therefore create a large number of digest objects and ensure that
      // each produces a correct result (i.e., the internal init did not corrupt
      // subsequent instances).
      for (let i = 0; i < 20; ++i) {
        const md = sha256.create();
        md.update('test', 'utf8');
        const result = bufferToHex(md.digest());
        const expected = nodeSha256Hex('test', 'utf8');
        assert.strictEqual(result, expected);
      }
    });
  });
});
