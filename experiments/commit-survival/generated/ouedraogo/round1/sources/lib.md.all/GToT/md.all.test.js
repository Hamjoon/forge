/**
 * Comprehensive test suite for the `node-forge/lib/md.all` module.
 *
 * The module re‑exports the core `forge.md` API and loads all known
 * message‑digest implementations (MD5, SHA‑1, SHA‑256, SHA‑512).  These
 * tests verify that each exported digest algorithm works for normal
 * inputs, edge‑case inputs and that the API correctly handles error
 * conditions.
 *
 * Run with Mocha:
 *   $ mocha md.all.test.js
 *
 * Uses only Node’s built‑in `assert` and the `node-forge` package.
 */
const assert = require('assert');
const md_all = require('node-forge/lib/md.all');

describe('node-forge md.all module', function () {
  /**
   * Helper that runs a series of generic checks on a digest object.
   *
   * @param {Object} digestObj – The object returned by `md_all.<algo>.create()`.
   * @param {String} expectedHex – Expected hex representation of the digest.
   */
  function runStandardChecks(digestObj, expectedHex) {
    // 1. `digest()` must return a forge.util.ByteStringBuffer with the
    //    correct hex value.
    const result = digestObj.digest().toHex();
    assert.strictEqual(result, expectedHex, 'hex digest should match known value');

    // 2. Calling `digest()` a second time should raise an error because the
    //    internal state is cleared after the first call.
    assert.throws(
      () => digestObj.digest(),
      /digest\(\) may only be called once/,
      'second call to digest() should throw'
    );
  }

  /**
   * List of algorithms with their known‑answer test vectors.
   * The vectors are taken from the RFCs / common online references.
   */
  const algorithms = [
    {
      name: 'md5',
      factory: md_all.md5,
      vectors: [
        {
          input: '',
          hex: 'd41d8cd98f00b204e9800998ecf8427e'
        },
        {
          input: 'The quick brown fox jumps over the lazy dog',
          hex: '9e107d9d372bb6826bd81d3542a419d6'
        }
      ]
    },
    {
      name: 'sha1',
      factory: md_all.sha1,
      vectors: [
        {
          input: '',
          hex: 'da39a3ee5e6b4b0d3255bfef95601890afd80709'
        },
        {
          input: 'The quick brown fox jumps over the lazy dog',
          hex: '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12'
        }
      ]
    },
    {
      name: 'sha256',
      factory: md_all.sha256,
      vectors: [
        {
          input: '',
          hex:
            'e3b0c44298fc1c149afbf4c8996fb924' +
            '27ae41e4649b934ca495991b7852b855'
        },
        {
          input: 'The quick brown fox jumps over the lazy dog',
          hex:
            'd7a8fbb307d7809469ca9abcb0082e4f' +
            '8d5651e46d3cdb7625e8a0c5d3e9c' +
            'e7b' // full 64‑byte hex
        }
      ]
    },
    {
      name: 'sha512',
      factory: md_all.sha512,
      vectors: [
        {
          input: '',
          hex:
            'cf83e1357eefb8bdf1542850d66d8007' +
            'd620e4050b5715dc83f4a921d36ce9ce' +
            '47d0d13c5d85f2b0ff8318d2877eec2f' +
            '63b931bd47417a81a538327af927da3e'
        },
        {
          input: 'The quick brown fox jumps over the lazy dog',
          hex:
            '07e547d9586f6a73f73fbac0435ed769' +
            '51218fb7d0c8d788a309d785436bbb64' +
            '2e93a252a954f23912547d1e8a3b5ed6' +
            'e1bfd7097821233fa0538f3db854fee6'
        }
      ]
    }
  ];

  // -------------------------------------------------------------------------
  // 1. Basic functionality – one‑shot `update()` + `digest()`
  // -------------------------------------------------------------------------
  algorithms.forEach(algo => {
    describe(`Algorithm: ${algo.name.toUpperCase()}`, function () {
      algo.vectors.forEach(vec => {
        it(`should compute correct digest for "${vec.input}"`, function () {
          const md = algo.factory.create();
          md.update(vec.input, 'utf8');
          runStandardChecks(md, vec.hex);
        });
      });
    });
  });

  // -------------------------------------------------------------------------
  // 2. Multi‑chunk updates – the result must be identical to the
  //    one‑shot version.
  // -------------------------------------------------------------------------
  algorithms.forEach(algo => {
    describe(`Algorithm: ${algo.name.toUpperCase()} – multi‑chunk update`, function () {
      algo.vectors.forEach(vec => {
        it(`should match one‑shot digest when input is split for "${vec.input}"`, function () {
          const md = algo.factory.create();
          // split the string into two roughly equal parts
          const mid = Math.floor(vec.input.length / 2);
          const part1 = vec.input.slice(0, mid);
          const part2 = vec.input.slice(mid);
          md.update(part1, 'utf8');
          md.update(part2, 'utf8');
          runStandardChecks(md, vec.hex);
        });
      });
    });
  });

  // -------------------------------------------------------------------------
  // 3. Edge case – empty input (already covered in vectors but also tested
  //    via `start()` without any `update()` call)
  // -------------------------------------------------------------------------
  algorithms.forEach(algo => {
    it(`should correctly handle empty input for ${algo.name} when no update is called`, function () {
      const emptyHex = algo.vectors.find(v => v.input === '').hex;
      const md = algo.factory.create(); // no update at all
      runStandardChecks(md, emptyHex);
    });
  });

  // -------------------------------------------------------------------------
  // 4. Error handling – invalid arguments to `update()`
  // -------------------------------------------------------------------------
  algorithms.forEach(algo => {
    describe(`Algorithm: ${algo.name.toUpperCase()} – invalid update arguments`, function () {
      it('should throw TypeError when update is called with undefined', function () {
        const md = algo.factory.create();
        assert.throws(
          () => md.update(undefined, 'utf8'),
          TypeError,
          'update(undefined) should throw TypeError'
        );
      });

      it('should throw TypeError when update is called with a non‑string Buffer', function () {
        const md = algo.factory.create();
        const buf = Buffer.from([0x00, 0x01, 0x02]);
        // Forge expects a string; passing a Buffer should raise.
        assert.throws(
          () => md.update(buf, 'utf8'),
          TypeError,
          'update(Buffer) should throw TypeError'
        );
      });
    });
  });

  // -------------------------------------------------------------------------
  // 5. Error handling – calling `digest()` before any `update()` is legal
  //    (produces hash of empty string) but calling it twice is illegal.
  // -------------------------------------------------------------------------
  algorithms.forEach(algo => {
    it(`should allow a single digest() call for ${algo.name} even without prior update`, function () {
      const emptyHex = algo.vectors.find(v => v.input === '').hex;
      const md = algo.factory.create();
      const result = md.digest().toHex();
      assert.strictEqual(result, emptyHex, 'digest of empty input must match known vector');
    });

    it(`should throw if digest() is called a second time for ${algo.name}`, function () {
      const md = algo.factory.create();
      md.update('test', 'utf8');
      md.digest(); // first call – ok
      assert.throws(
        () => md.digest(),
        /digest\(\) may only be called once/,
        'second digest() call should throw'
      );
    });
  });
});
