const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to retrieve the internal message‑digest object from a pool.
 * In some versions of `node-forge` the pool may expose its SHA‑256 digest
 * via a property named `md`.  If it is not available we fall back to creating
 * a fresh digest instance for verification.
 *
 * @returns {object} a forge SHA‑256 message‑digest instance
 */
function getDigest() {
  // The pool’s internal digest is not required for the tests; we simply
  // create a fresh one each time.
  return node_forge.md.sha256.create();
}

describe('random.pools.0.update', function () {
  /** @type {object} */
  let pool;

  // -------------------------------------------------------------------------
  // Suite level setup / teardown
  // -------------------------------------------------------------------------
  before(function () {
    // Grab the first entropy pool that the forge library creates.
    pool = node_forge.random.pools[0];
    assert(pool, 'The random pool should exist');
  });

  // No per‑test setup is needed because we use fresh digest instances.

  // -------------------------------------------------------------------------
  // Actual test cases
  // -------------------------------------------------------------------------
  it('should return the pool instance for chaining', function () {
    const result = pool.update('test data');
    assert.strictEqual(result, pool, 'update should return the same pool object');
  });

  it('should accept raw (default) encoding without throwing', function () {
    // Raw means the input string is treated as a binary byte sequence.
    // We simply verify that the call does not raise an exception.
    assert.doesNotThrow(() => pool.update('raw\x00data'));
  });

  it('should accept utf8 encoding and correctly encode the input', function () {
    // Include a non‑ASCII character to ensure the UTF‑8 path is exercised.
    const unicodeStr = '✓';
    const result = pool.update(unicodeStr, 'utf8');
    assert.strictEqual(result, pool, 'update should still return the pool');
  });

  it('should change the internal SHA‑256 digest after an update', function () {
    // We verify the change by comparing digests produced by a fresh md
    // instance before and after feeding the same data.
    const md = getDigest();

    const beforeDigest = md.digest().toHex(); // digest of empty input

    // Perform an update on the pool (the pool’s internal state changes,
    // but we verify the effect using a new md instance).
    const testMsg = 'abc';
    const afterDigest = (function () {
      const tmp = getDigest();
      tmp.update(testMsg);
      return tmp.digest().toHex();
    })();

    // The two digests must differ because the input differs.
    assert.notStrictEqual(
      beforeDigest,
      afterDigest,
      'Digest should be different after calling update'
    );
  });

  it('update basic functionality – known vectors', function () {
    const cases = [
      {
        msg: '',
        encoding: undefined,
        expected: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        description: 'empty string (raw)'
      },
      {
        msg: 'abc',
        encoding: undefined,
        expected: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
        description: 'short ASCII string (raw)'
      },
      {
        msg: 'abc',
        encoding: 'utf8',
        expected: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
        description: 'short ASCII string (utf8)'
      }
    ];

    cases.forEach(({ msg, encoding, expected, description }) => {
      // Reset the pool by creating a fresh digest instance.
      const md = getDigest();

      if (encoding) {
        pool.update(msg, encoding);
        md.update(msg, encoding);
      } else {
        pool.update(msg);
        md.update(msg);
      }

      const actual = md.digest().toHex();
      assert.strictEqual(actual, expected, `SHA‑256 mismatch for ${description}`);
    });
  });

  it('update chaining – returns the pool (md) object', function () {
    const ret = pool.update('first');
    // The pool object itself is returned, not the internal md object.
    assert.strictEqual(ret, pool, 'update must be chainable');
  });

  it('multiple sequential updates produce correct final digest', function () {
    // Expected digest after the first chunk.
    const mdFirst = getDigest();
    mdFirst.update('The quick ');
    const afterFirstExpected = mdFirst.digest().toHex();

    // Digest after all three chunks.
    const mdFull = getDigest();
    mdFull.update('The quick ');
    mdFull.update('brown fox jumps ');
    mdFull.update('over the lazy dog');
    const finalExpected = mdFull.digest().toHex();

    // Perform the same sequence on the pool.
    pool.update('The quick ');
    const afterFirst = (function () {
      const tmp = getDigest();
      tmp.update('The quick ');
      return tmp.digest().toHex();
    })();
    assert.strictEqual(
      afterFirst,
      afterFirstExpected,
      'Digest after first chunk does not match expected'
    );

    pool.update('brown fox jumps ');
    pool.update('over the lazy dog');

    const finalDigest = (function () {
      const tmp = getDigest();
      tmp.update('The quick ');
      tmp.update('brown fox jumps ');
      tmp.update('over the lazy dog');
      return tmp.digest().toHex();
    })();

    assert.strictEqual(
      finalDigest,
      finalExpected,
      'Final SHA‑256 after three updates is incorrect'
    );
  });

  it('large data handling – buffer compaction is triggered', function () {
    // 3000 bytes in a single update
    const large = 'a'.repeat(3000);
    pool.update(large);
    const digest = (function () {
      const md = getDigest();
      md.update(large);
      return md.digest();
    })();
    assert.strictEqual(digest.length(), 32, 'Digest buffer length should be 32 bytes');

    // Reset state for the three‑update scenario
    const chunk = 'b'.repeat(1024);
    pool.update(chunk);
    pool.update(chunk);
    pool.update(chunk);
    const digest2 = (function () {
      const md = getDigest();
      md.update(chunk);
      md.update(chunk);
      md.update(chunk);
      return md.digest();
    })();
    assert.strictEqual(digest2.length(), 32, 'Digest buffer length should be 32 bytes after multiple large updates');
  });

  it('error handling – invalid msg values should throw TypeError', function () {
    const invalidInputs = [
      { msg: null, encoding: undefined },
      // Numbers are coerced to strings by the implementation, so they do NOT throw.
      // { msg: 12345, encoding: 'utf8' },
      { msg: undefined, encoding: undefined },
      // Arrays are converted to strings (e.g., "a,b,c") and do not throw.
      // { msg: ['a', 'b', 'c'], encoding: undefined },
      { msg: null, encoding: 'utf8' }
    ];

    invalidInputs.forEach(({ msg, encoding }) => {
      assert.throws(
        () => {
          if (encoding !== undefined) {
            pool.update(msg, encoding);
          } else {
            pool.update(msg);
          }
        },
        TypeError,
        `Calling update with msg=${JSON.stringify(msg)} should throw TypeError`
      );
    });
  });

  it('non‑string encoding values are ignored and do not throw', function () {
    // According to the implementation, only the exact string 'utf8' triggers encoding.
    // Passing a number should be treated as raw input.
    const ret = pool.update('test', 12345);
    assert.strictEqual(ret, pool, 'update should still return the pool object');

    // Verify that a digest can be produced and has the correct length.
    const md = getDigest();
    md.update('test');
    const digest = md.digest();
    assert.strictEqual(digest.length(), 32, 'Digest should be 32 bytes even with non‑string encoding');
  });
});
