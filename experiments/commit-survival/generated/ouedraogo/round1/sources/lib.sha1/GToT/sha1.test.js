/**
 * Mocha test suite for the SHA‑1 implementation in node‑forge (lib/sha1.js)
 *
 * The tests cover:
 * 1. Exported API verification
 * 2. Basic functional correctness using known test vectors
 * 3. UTF‑8 handling
 * 4. Large input handling
 * 5. Multiple incremental updates
 * 6. Reset behaviour via .start()
 * 7. Empty input handling
 * 8. Error handling for invalid arguments
 *
 * The expected digests are generated with Node's built‑in crypto module
 * to avoid any reliance on third‑party test data.
 *
 * Run with:  mocha sha1.test.js
 */

const assert = require('assert');
const crypto = require('crypto');
const forge = require('node-forge');
const sha1 = require('node-forge/lib/sha1'); // the module under test

/**
 * Helper – returns the SHA‑1 digest of a forge MD object as a hex string.
 * @param {Object} md - forge MD object (result of sha1.create())
 * @returns {string} hex representation of the digest
 */
function digestHex(md) {
  // md.digest() returns a forge ByteBuffer
  return forge.util.bytesToHex(md.digest().bytes());
}

/**
 * Helper – computes SHA‑1 using Node's crypto for a given message.
 * @param {string|Buffer} msg - input message
 * @param {string} [encoding='utf8'] - encoding used by crypto when msg is a string
 * @returns {string} hex digest
 */
function nodeCryptoSha1(msg, encoding = 'utf8') {
  return crypto.createHash('sha1').update(msg, encoding).digest('hex');
}

/**
 * List of exported members (public API) that we expect to exist.
 */
const exportedFunctions = [
  { name: 'create', type: 'function' }
];

describe('sha1 module – exported API', function () {
  it('should expose the expected functions', function () {
    exportedFunctions.forEach(fn => {
      assert.strictEqual(
        typeof sha1[fn.name],
        fn.type,
        `sha1.${fn.name} should be a ${fn.type}`
      );
    });
  });
});

/**
 * Basic functional tests – known SHA‑1 vectors.
 */
describe('sha1.create() – basic functionality', function () {
  it('should correctly hash the empty string', function () {
    const md = sha1.create();
    const expected = nodeCryptoSha1('');
    assert.strictEqual(digestHex(md), expected);
  });

  it('should correctly hash "abc"', function () {
    const md = sha1.create();
    md.update('abc');
    const expected = nodeCryptoSha1('abc');
    assert.strictEqual(digestHex(md), expected);
  });

  it('should correctly hash a longer ASCII string', function () {
    const msg = 'The quick brown fox jumps over the lazy dog';
    const md = sha1.create();
    md.update(msg);
    const expected = nodeCryptoSha1(msg);
    assert.strictEqual(digestHex(md), expected);
  });

  it('should correctly hash a UTF‑8 string when encoding is specified', function () {
    const msg = '✓ à la mode';
    const md = sha1.create();
    md.update(msg, 'utf8'); // explicit utf8 encoding
    const expected = nodeCryptoSha1(msg, 'utf8');
    assert.strictEqual(digestHex(md), expected);
  });
});

/**
 * Incremental update tests – ensure that splitting the input does not affect the result.
 */
describe('sha1 incremental updates', function () {
  const msg = 'The quick brown fox jumps over the lazy dog';

  it('single update vs. multiple updates produce the same digest', function () {
    // single update
    const mdSingle = sha1.create();
    mdSingle.update(msg);
    const singleDigest = digestHex(mdSingle);

    // multiple updates (split into three parts)
    const mdMulti = sha1.create();
    mdMulti.update(msg.slice(0, 10));
    mdMulti.update(msg.slice(10, 30));
    mdMulti.update(msg.slice(30));
    const multiDigest = digestHex(mdMulti);

    assert.strictEqual(singleDigest, multiDigest);
    // also compare with Node's crypto result
    const expected = nodeCryptoSha1(msg);
    assert.strictEqual(singleDigest, expected);
  });
});

/**
 * Large input handling – verify that the implementation works for data spanning many blocks.
 */
describe('sha1 large input handling', function () {
  // 10 000 “a” characters (~10 KB) – comfortably over several 64‑byte blocks
  const largeMsg = 'a'.repeat(10_000);

  it('should correctly hash a large input', function () {
    const md = sha1.create();
    md.update(largeMsg);
    const expected = nodeCryptoSha1(largeMsg);
    assert.strictEqual(digestHex(md), expected);
  });

  it('should correctly hash a large input supplied in many small chunks', function () {
    const md = sha1.create();
    // feed the same string in 100‑byte chunks
    for (let i = 0; i < largeMsg.length; i += 100) {
      md.update(largeMsg.slice(i, i + 100));
    }
    const expected = nodeCryptoSha1(largeMsg);
    assert.strictEqual(digestHex(md), expected);
  });
});

/**
 * Reset behaviour – calling .start() should reset the internal state.
 */
describe('sha1 state reset', function () {
  const msg = 'reset‑test';

  it('should produce identical digests after a manual reset', function () {
    const md = sha1.create();
    md.update(msg);
    const first = digestHex(md);

    // reset the digest object
    md.start();
    md.update(msg);
    const second = digestHex(md);

    assert.strictEqual(first, second);
    // also verify against Node's crypto
    const expected = nodeCryptoSha1(msg);
    assert.strictEqual(first, expected);
  });
});

/**
 * Edge‑case handling – empty updates, double digests, and invalid arguments.
 */
describe('sha1 edge cases and error handling', function () {
  it('calling digest() without any prior update should return the hash of an empty string', function () {
    const md = sha1.create();
    const expected = nodeCryptoSha1('');
    assert.strictEqual(digestHex(md), expected);
  });

  it('calling digest() twice should return the same result (digest is pure)', function () {
    const md = sha1.create();
    md.update('stable');
    const first = digestHex(md);
    const second = digestHex(md); // second call without new updates
    assert.strictEqual(first, second);
  });

  it('should throw when update() receives a non‑string, non‑Buffer argument', function () {
    const md = sha1.create();
    assert.throws(() => {
      md.update(12345); // numbers do not have a .length property => TypeError
    }, /TypeError|undefined/);
  });

  it('should correctly handle raw (binary) data passed as a string of bytes', function () {
    // Create a Buffer with arbitrary binary data
    const binary = Buffer.from([0x00, 0xff, 0x7a, 0x33, 0x00, 0x01]);
    // Pass it as a raw string (forge expects raw bytes)
    const md = sha1.create();
    md.update(binary.toString('binary'), 'raw');
    const expected = nodeCryptoSha1(binary);
    assert.strictEqual(digestHex(md), expected);
  });
});

/**
 * Indirect verification that internal initialization (_init) and block processing (_update)
 * have been performed correctly.  The above tests already exercise those code paths,
 * but we add a dedicated sanity check that creating a new digest object after a prior
 * one does not cause any state leakage.
 */
describe('sha1 multiple instances independence', function () {
  it('different instances should not share state', function () {
    const md1 = sha1.create();
    const md2 = sha1.create();

    md1.update('first');
    const digest1 = digestHex(md1);

    md2.update('second');
    const digest2 = digestHex(md2);

    // The digests must differ because the inputs differ
    assert.notStrictEqual(digest1, digest2);

    // Verify each against Node's crypto
    assert.strictEqual(digest1, nodeCryptoSha1('first'));
    assert.strictEqual(digest2, nodeCryptoSha1('second'));
  });
});
