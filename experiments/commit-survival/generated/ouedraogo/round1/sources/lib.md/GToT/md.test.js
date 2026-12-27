/**
 * Comprehensive Mocha test suite for the `node-forge/lib/md` module.
 *
 * The tests cover:
 *   • Exported digest algorithm factories (md5, sha1, sha224, sha256, sha384, sha512)
 *   • Correctness against known test vectors
 *   • Typical usage patterns (single update, multiple updates, start/reset)
 *   • Edge‑cases and error handling (empty input, unsupported encoding, misuse)
 *
 * Run with:
 *   mocha md.test.js
 *
 * Note: Only Node's built‑in `assert` module and the `node-forge` package are used.
 */

const assert = require('assert');
const md = require('node-forge/lib/md');

// Helper to compute a digest using a fresh digester – used for multi‑update comparison.
function computeDigest(alg, data, encoding = 'utf8') {
  const digester = md[alg].create();
  digester.update(data, encoding);
  return digester.digest().toHex();
}

// -----------------------------------------------------------------------------
// Known good test vectors (source: RFCs & common reference implementations)
// -----------------------------------------------------------------------------
const testVectors = [
  // MD5
  {
    alg: 'md5',
    input: '',
    hex: 'd41d8cd98f00b204e9800998ecf8427e'
  },
  {
    alg: 'md5',
    input: 'abc',
    hex: '900150983cd24fb0d6963f7d28e17f72'
  },
  // SHA‑1
  {
    alg: 'sha1',
    input: '',
    hex: 'da39a3ee5e6b4b0d3255bfef95601890afd80709'
  },
  {
    alg: 'sha1',
    input: 'abc',
    hex: 'a9993e364706816aba3e25717850c26c9cd0d89d'
  },
  // SHA‑224
  {
    alg: 'sha224',
    input: '',
    hex: 'd14a028c2a3a2bc9476102bb288234c415a2b01f828ea62ac5b3e42f'
  },
  {
    alg: 'sha224',
    input: 'abc',
    hex: '23097d223405d8228642a477bda255b32aadbce4bda0b3f7e36c9da7'
  },
  // SHA‑256
  {
    alg: 'sha256',
    input: '',
    hex: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  },
  {
    alg: 'sha256',
    input: 'abc',
    hex: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  },
  // SHA‑384
  {
    alg: 'sha384',
    input: '',
    hex: '38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b'
  },
  {
    alg: 'sha384',
    input: 'abc',
    hex: 'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7'
  },
  // SHA‑512
  {
    alg: 'sha512',
    input: '',
    hex: 'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e'
  },
  {
    alg: 'sha512',
    input: 'abc',
    hex: 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f'
  }
];

// -----------------------------------------------------------------------------
// Begin Mocha suite
// -----------------------------------------------------------------------------
describe('node-forge md module', function () {
  // -------------------------------------------------------------------------
  // 1. Verify that each exported algorithm factory exists and is callable.
  // -------------------------------------------------------------------------
  ['md5', 'sha1', 'sha224', 'sha256', 'sha384', 'sha512'].forEach(function (alg) {
    it(`should expose a "${alg}" factory with a create() method`, function () {
      assert.ok(md[alg], `md.${alg} should be defined`);
      assert.strictEqual(typeof md[alg].create, 'function', `md.${alg}.create should be a function`);
    });
  });

  // -------------------------------------------------------------------------
  // 2. Correctness against known test vectors.
  // -------------------------------------------------------------------------
  testVectors.forEach(function (vec) {
    it(`should compute correct ${vec.alg.toUpperCase()} digest for "${vec.input}"`, function () {
      const digester = md[vec.alg].create();
      // The API accepts an explicit encoding; using 'utf8' for string inputs.
      digester.update(vec.input, 'utf8');
      const result = digester.digest().toHex();
      assert.strictEqual(result, vec.hex);
    });
  });

  // -------------------------------------------------------------------------
  // 3. Typical usage patterns
  // -------------------------------------------------------------------------
  it('should allow multiple incremental updates (sha256)', function () {
    const digester = md.sha256.create();
    digester.update('abc', 'utf8');
    digester.update('def', 'utf8');
    const incremental = digester.digest().toHex();

    // Compute the same value in a single step for verification.
    const singlePass = computeDigest('sha256', 'abcdef', 'utf8');
    assert.strictEqual(incremental, singlePass);
  });

  it('should reset correctly after start() (sha1)', function () {
    const d1 = md.sha1.create();
    d1.update('first', 'utf8');
    d1.start();               // reset internal state
    d1.update('first', 'utf8');
    const resultAfterReset = d1.digest().toHex();

    const d2 = md.sha1.create();
    d2.update('first', 'utf8');
    const directResult = d2.digest().toHex();

    assert.strictEqual(resultAfterReset, directResult);
  });

  // -------------------------------------------------------------------------
  // 4. Edge cases and error handling
  // -------------------------------------------------------------------------
  it('should correctly digest an empty string for all algorithms', function () {
    const emptyHashes = {
      md5:    'd41d8cd98f00b204e9800998ecf8427e',
      sha1:   'da39a3ee5e6b4b0d3255bfef95601890afd80709',
      sha224: 'd14a028c2a3a2bc9476102bb288234c415a2b01f828ea62ac5b3e42f',
      sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      sha384: '38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b',
      sha512: 'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e'
    };
    Object.keys(emptyHashes).forEach(function (alg) {
      const digester = md[alg].create();
      digester.update('', 'utf8');
      const result = digester.digest().toHex();
      assert.strictEqual(result, emptyHashes[alg], `${alg} empty‑string digest mismatch`);
    });
  });

  it('should throw an error when an unsupported encoding is supplied', function () {
    const digester = md.sha256.create();
    assert.throws(
      () => digester.update('test', 'unsupported-encoding'),
      /encoding/,
      'Expected an error for unsupported encoding'
    );
  });

  it('should produce identical digests when digest() is called multiple times without further updates', function () {
    const digester = md.sha1.create();
    digester.update('repeat', 'utf8');
    const first = digester.digest().toHex();
    const second = digester.digest().toHex(); // second call should return the same value
    assert.strictEqual(first, second);
  });

  // -------------------------------------------------------------------------
  // 5. Internal exposure verification
  // -------------------------------------------------------------------------
  it('should expose algorithm implementations via md.algorithms', function () {
    assert.ok(md.algorithms, 'md.algorithms object should exist');
    ['md5', 'sha1', 'sha224', 'sha256', 'sha384', 'sha512'].forEach(function (alg) {
      assert.ok(md.algorithms[alg], `md.algorithms should contain "${alg}"`);
    });
  });
});
