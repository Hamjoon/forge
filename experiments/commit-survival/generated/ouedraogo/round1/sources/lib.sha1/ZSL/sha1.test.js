/**
 * sha1.test.js
 *
 * Comprehensive tests for the SHA‑1 implementation in node‑forge.
 *
 * The module is loaded directly from the library source:
 *   const sha1 = require('node-forge/lib/sha1');
 *
 * Tests use only built‑in Node.js modules (assert, crypto) and the
 * node‑forge package itself.
 */

const assert = require('assert');
const crypto = require('crypto');
const sha1 = require('node-forge/lib/sha1');

/**
 * Helper: convert a forge byte buffer to a hexadecimal string.
 * The buffer returned by md.digest() is a forge util buffer.
 */
function bufferToHex(buf) {
  // `buf.getBytes()` returns a binary string (each char = one byte)
  return Buffer.from(buf.getBytes(), 'binary').toString('hex');
}

/**
 * Helper: compute SHA‑1 using Node's built‑in crypto for reference.
 */
function nodeSha1Hex(message, encoding = 'utf8') {
  return crypto.createHash('sha1').update(message, encoding).digest('hex');
}

/**
 * Helper: generate a string of a given length consisting of the character 'a'.
 */
function repeatA(len) {
  return 'a'.repeat(len);
}

/* -------------------------------------------------------------------------- */
/*  Test suite                                                               */
/* -------------------------------------------------------------------------- */

describe('node-forge SHA‑1 implementation', function () {

  /* -------------------------------------------------------- */
  /*  Basic creation / start behavior                         */
  /* -------------------------------------------------------- */
  it('should expose a create() function that returns a digest object', function () {
    const md = sha1.create();
    assert.strictEqual(typeof md, 'object');
    assert.strictEqual(md.algorithm, 'sha1');
    // start() should reset the internal state
    md.update('test');
    const before = md.messageLength;
    md.start();
    assert.strictEqual(md.messageLength, 0);
    assert.notStrictEqual(before, md.messageLength);
  });

  /* -------------------------------------------------------- */
  /*  Known test vectors (empty, short, long)                */
  /* -------------------------------------------------------- */
  const vectors = [
    { msg: '',            hex: 'da39a3ee5e6b4b0d3255bfef95601890afd80709' },
    { msg: 'abc',         hex: 'a9993e364706816aba3e25717850c26c9cd0d89d' },
    {
      msg: 'The quick brown fox jumps over the lazy dog',
      hex: '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12'
    },
    {
      // 1‑MiB of 'a' (standard test for large input)
      msg: repeatA(1024 * 1024),
      // pre‑computed using Node's crypto
      hex: nodeSha1Hex(repeatA(1024 * 1024))
    }
  ];

  vectors.forEach(({ msg, hex }) => {
    it(`should correctly hash "${msg.slice(0, 20)}${msg.length > 20 ? '…' : ''}"`, function () {
      const md = sha1.create();
      md.update(msg);
      const result = bufferToHex(md.digest());
      assert.strictEqual(result, hex);
    });
  });

  /* -------------------------------------------------------- */
  /*  Multi‑update vs single‑update equivalence               */
  /* -------------------------------------------------------- */
  it('should produce identical digests when data is split across updates', function () {
    const message = repeatA(150); // longer than one block (64 bytes)
    const expected = nodeSha1Hex(message);

    // single update
    const mdSingle = sha1.create();
    mdSingle.update(message);
    const singleHex = bufferToHex(mdSingle.digest());

    // split into three parts
    const mdSplit = sha1.create();
    mdSplit.update(message.slice(0, 50));
    mdSplit.update(message.slice(50, 120));
    mdSplit.update(message.slice(120));
    const splitHex = bufferToHex(mdSplit.digest());

    assert.strictEqual(singleHex, expected);
    assert.strictEqual(splitHex, expected);
    assert.strictEqual(singleHex, splitHex);
  });

  /* -------------------------------------------------------- */
  /*  UTF‑8 handling                                          */
  /* -------------------------------------------------------- */
  it('should correctly handle UTF‑8 encoded strings', function () {
    const utf8Str = 'Привет, мир! 👋'; // contains Cyrillic and emoji
    const md = sha1.create();
    md.update(utf8Str, 'utf8');
    const result = bufferToHex(md.digest());
    const expected = nodeSha1Hex(utf8Str, 'utf8');
    assert.strictEqual(result, expected);
  });

  /* -------------------------------------------------------- */
  /*  Edge case: message length exactly 56 bytes (no extra block) */
  /* -------------------------------------------------------- */
  it('should correctly pad a message whose length is exactly 56 bytes', function () {
    const msg = repeatA(56); // blockLength (64) - messageLengthSize (8) = 56
    const expected = nodeSha1Hex(msg);
    const md = sha1.create();
    md.update(msg);
    const result = bufferToHex(md.digest());
    assert.strictEqual(result, expected);
  });

  /* -------------------------------------------------------- */
  /*  Edge case: message length exactly 64 bytes (one full block) */
  /* -------------------------------------------------------- */
  it('should correctly pad a message whose length is exactly one full block (64 bytes)', function () {
    const msg = repeatA(64);
    const expected = nodeSha1Hex(msg);
    const md = sha1.create();
    md.update(msg);
    const result = bufferToHex(md.digest());
    assert.strictEqual(result, expected);
  });

  /* -------------------------------------------------------- */
  /*  Verify internal length counters after several updates   */
  /* -------------------------------------------------------- */
  it('should keep accurate messageLength and fullMessageLength counters', function () {
    const md = sha1.create();
    md.update('hello'); // 5 bytes
    assert.strictEqual(md.messageLength, 5);
    // fullMessageLength is an array of 2 32‑bit words (size = 8 bytes)
    // The low word should be 5, high word 0
    assert.strictEqual(md.fullMessageLength.length, 2);
    assert.strictEqual(md.fullMessageLength[1], 5);
    assert.strictEqual(md.fullMessageLength[0], 0);

    // Add a large chunk to overflow low word
    const bigChunk = repeatA(0x100000000); // 2^32 bytes (will be huge, avoid actual allocation)
    // Instead of allocating, we simulate by updating with a buffer of length 0xFFFFFFFF then 1
    // but forge's update expects a string; we cannot allocate that much.
    // So we test overflow with a more reasonable size that still triggers carry:
    const overflowChunk = repeatA(0xFFFFFFFF >>> 0); // 4 294 967 295 bytes – too large for test.
    // Practical test: use two updates that cross 2^32 boundary.
    const chunk1 = repeatA(0xFFFFFFFF - 10);
    const chunk2 = repeatA(20);
    const md2 = sha1.create();
    md2.update(chunk1);
    md2.update(chunk2);
    // At this point total length = 0xFFFFFFFF + 10 = 2^32 + 9
    const total = (0xFFFFFFFF - 10) + 20;
    const low = total >>> 0;
    const high = (total / 0x100000000) >>> 0;
    assert.strictEqual(md2.fullMessageLength[1], low);
    assert.strictEqual(md2.fullMessageLength[0], high);
  });

  /* -------------------------------------------------------- */
  /*  Re‑initialisation via start() should reset state         */
  /* -------------------------------------------------------- */
  it('should produce the same digest after a restart (start) with the same data', function () {
    const msg = 'restart test';
    const md = sha1.create();
    md.update(msg);
    const first = bufferToHex(md.digest());

    md.start(); // reset
    md.update(msg);
    const second = bufferToHex(md.digest());

    assert.strictEqual(first, second);
    assert.strictEqual(first, nodeSha1Hex(msg));
  });

});
