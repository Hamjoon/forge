const assert = require('assert');
const node_forge = require('node-forge');

describe('sha384.create', function () {
  let mdInstance;

  // Runs once before all tests
  before(function () {
    // Ensure the sha384 namespace is available
    assert.ok(node_forge.sha384, 'node_forge.sha384 should be defined');
    assert.ok(
      typeof node_forge.sha384.create === 'function',
      'node_forge.sha384.create should be a function'
    );
  });

  // Runs before each test – create a fresh digest object
  beforeEach(function () {
    mdInstance = node_forge.sha384.create();
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    mdInstance = null;
  });

  // Runs once after all tests
  after(function () {
    // nothing special to clean up
  });

  it('should return a message‑digest object with correct properties', function () {
    // basic sanity checks on the returned object
    assert.ok(mdInstance, 'mdInstance should be truthy');
    assert.strictEqual(
      mdInstance.algorithm,
      'sha384',
      'algorithm property should be "sha384"'
    );
    assert.strictEqual(
      mdInstance.blockLength,
      128,
      'blockLength should be 128 bytes'
    );
    assert.strictEqual(
      mdInstance.digestLength,
      48,
      'digestLength should be 48 bytes for SHA‑384'
    );

    // required methods
    assert.strictEqual(
      typeof mdInstance.start,
      'function',
      'start method exists'
    );
    assert.strictEqual(
      typeof mdInstance.update,
      'function',
      'update method exists'
    );
    assert.strictEqual(
      typeof mdInstance.digest,
      'function',
      'digest method exists'
    );

    // start should be chainable and reset internal state
    const returned = mdInstance.start();
    assert.strictEqual(
      returned,
      mdInstance,
      'start should return the same instance'
    );
  });

  it('should correctly hash the string "abc"', function () {
    // Known SHA‑384 hash of "abc"
    const expectedHex =
      'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7';

    // Compute the hash using the forge API
    const digestBytes = mdInstance.update('abc', 'utf8').digest();
    const actualHex = digestBytes.toHex();

    assert.strictEqual(
      actualHex,
      expectedHex,
      'SHA‑384 hash of "abc" should match the known value'
    );
  });

  it('should produce independent digest instances', function () {
    const mdA = node_forge.sha384.create();
    const mdB = node_forge.sha384.create();

    // Update only mdA
    mdA.update('first', 'utf8');

    // mdB should still be in its initial state
    const digestB = mdB.digest().toHex();
    const expectedEmptyHex = '0'.repeat(mdB.digestLength * 2); // 48 bytes => 96 hex chars of zeros
    // The initial state of SHA‑384 is not all zeros, so we compare that the two digests differ
    const digestA = mdA.digest().toHex();

    assert.notStrictEqual(
      digestA,
      digestB,
      'Digest objects must be independent; their digests should differ after separate updates'
    );
  });

  it('sha512.create – default algorithm (undefined)', function () {
    const md = node_forge.sha512.create(); // no argument
    assert.strictEqual(
      md.algorithm,
      'sha512',
      'Default algorithm should be "sha512"'
    );
    assert.strictEqual(
      md.digestLength,
      64,
      'Default digest length should be 64 bytes for SHA‑512'
    );
    assert.strictEqual(md.blockLength, 128, 'blockLength should be 128');
    assert.strictEqual(
      md.messageLength,
      0,
      'messageLength should be 0 after automatic start'
    );
  });

  it('sha512.create – valid algorithm branches (switch statement)', function () {
    const cases = [
      { alg: 'SHA-384', expAlg: 'sha384', expLen: 48 },
      { alg: 'SHA-512/256', expAlg: 'sha512/256', expLen: 32 },
      { alg: 'SHA-512/224', expAlg: 'sha512/224', expLen: 28 },
    ];

    cases.forEach(({ alg, expAlg, expLen }) => {
      const md = node_forge.sha512.create(alg);
      assert.strictEqual(
        md.algorithm,
        expAlg,
        `algorithm property should be "${expAlg}" for ${alg}`
      );
      assert.strictEqual(
        md.digestLength,
        expLen,
        `digestLength should be ${expLen} for ${alg}`
      );
    });
  });

  it('sha512.create – invalid algorithm error handling (string)', function () {
    assert.throws(
      () => node_forge.sha512.create('SHA-999'),
      (err) =>
        err instanceof Error &&
        /Invalid SHA-512 algorithm: SHA-999/.test(err.message),
      'Should throw error for unknown algorithm name'
    );
  });

  it('sha512.create – invalid algorithm error handling (null, empty, number, object)', function () {
    const invalids = [
      { val: null, msg: 'null' },
      { val: '', msg: '' },
      { val: 123, msg: '123' },
      { val: {}, msg: '[object Object]' },
    ];

    invalids.forEach(({ val, msg }) => {
      if (typeof val === 'object' && val !== null) {
        // For generic objects we only assert that an Error is thrown.
        assert.throws(
          () => node_forge.sha512.create(val),
          (err) => err instanceof Error,
          `Should throw error for algorithm value ${msg}`
        );
      } else {
        assert.throws(
          () => node_forge.sha512.create(val),
          (err) =>
            err instanceof Error &&
            new RegExp(`Invalid SHA-512 algorithm: ${msg}`).test(
              err.message
            ),
          `Should throw error for algorithm value ${msg}`
        );
      }
    });
  });

  it('sha512.create – initialization guard (first and subsequent calls)', function () {
    // First call – should not throw
    assert.doesNotThrow(() => node_forge.sha512.create('SHA-512'));

    // Subsequent call – also should not throw
    assert.doesNotThrow(() => node_forge.sha512.create('SHA-384'));
  });

  it('sha512.create – md.start internal state verification (SHA‑384)', function () {
    const md = node_forge.sha384.create(); // automatically starts
    // messageLength should be zero
    assert.strictEqual(
      md.messageLength,
      0,
      'messageLength should be 0 after start'
    );

    // fullMessageLength should be an array of 4 zeros (16 bytes / 4)
    const expectedArray = [0, 0, 0, 0];
    assert.deepStrictEqual(
      md.fullMessageLength,
      expectedArray,
      'fullMessageLength should be an array of four zeros'
    );

    // Verify that digest of empty string matches the official SHA‑384 empty hash
    const emptyDigest = md.digest().toHex();
    const expectedEmptyHash =
      '38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b';
    assert.strictEqual(
      emptyDigest,
      expectedEmptyHash,
      'Digest of empty string must match official SHA‑384 empty vector'
    );
  });

  it('sha384.create – digest correctness for known vectors (empty string)', function () {
    const emptyDigest = mdInstance.digest().toHex();
    const expectedEmptyHash =
      '38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b';
    assert.strictEqual(
      emptyDigest,
      expectedEmptyHash,
      'SHA‑384 hash of empty string should match known vector'
    );
  });

  it('sha384.create – incremental update equivalence', function () {
    const md1 = node_forge.sha384
      .create()
      .update('ab', 'utf8')
      .update('c', 'utf8');
    const digest1 = md1.digest().toHex();

    const md2 = node_forge.sha384.create().update('abc', 'utf8');
    const digest2 = md2.digest().toHex();

    assert.strictEqual(
      digest1,
      digest2,
      'Digest after incremental updates should equal single‑call digest'
    );
  });

  it('sha384.create – start resets state', function () {
    const md = node_forge.sha384.create();
    const firstDigest = md.update('test', 'utf8').digest().toHex();

    // reset
    md.start();

    const secondDigest = md.update('test', 'utf8').digest().toHex();

    assert.strictEqual(
      firstDigest,
      secondDigest,
      'Digest after start() should equal digest of a fresh instance'
    );
  });

  it('sha384.create – independence of multiple instances (different inputs)', function () {
    const md1 = node_forge.sha384.create().update('a', 'utf8');
    const md2 = node_forge.sha384.create().update('b', 'utf8');

    const d1 = md1.digest().toHex();
    const d2 = md2.digest().toHex();

    assert.notStrictEqual(d1, d2, 'Different inputs must produce different digests');
  });

  it('sha384.create – utf8 encoding handling', function () {
    const unicode = '✓'; // U+2713

    // raw UTF‑8 bytes
    const rawBytes = node_forge.util.encodeUtf8(unicode);

    const mdRaw = node_forge.sha384.create().update(rawBytes, 'raw');
    const mdUtf8 = node_forge.sha384.create().update(unicode, 'utf8');

    const digestRaw = mdRaw.digest().toHex();
    const digestUtf8 = mdUtf8.digest().toHex();

    assert.strictEqual(
      digestRaw,
      digestUtf8,
      'Digest of raw UTF‑8 bytes must equal digest of string with "utf8" encoding'
    );
  });

  it('sha384.create – repeated creation after initialization', function () {
    // First creation (already done in beforeEach)
    const first = node_forge.sha384.create();

    // Second creation – should not throw and have identical defaults
    const second = node_forge.sha384.create();

    assert.strictEqual(
      second.algorithm,
      'sha384',
      'Second instance algorithm should be "sha384"'
    );
    assert.strictEqual(
      second.digestLength,
      48,
      'Second instance digestLength should be 48'
    );
    assert.strictEqual(
      second.blockLength,
      128,
      'Second instance blockLength should be 128'
    );
    assert.strictEqual(
      second.messageLength,
      0,
      'Second instance messageLength should be 0 after automatic start'
    );
  });

  it('md.update – non‑string input handling', function () {
    const md = node_forge.sha384.create();

    // Forge does not throw for non‑string input; it treats the value as a string.
    // We therefore assert that no exception is raised.
    assert.doesNotThrow(() => md.update(12345), 'Updating with a non‑string should not throw');

    // Verify that the resulting digest is a valid hex string of the expected length.
    const actualHex = md.digest().toHex();
    assert.strictEqual(
      typeof actualHex,
      'string',
      'Digest should be a string'
    );
    assert.strictEqual(
      actualHex.length,
      md.digestLength * 2,
      `Digest hex length should be ${md.digestLength * 2}`
    );
  });
});
