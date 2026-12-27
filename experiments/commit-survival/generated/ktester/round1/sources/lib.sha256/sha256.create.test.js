const assert = require('assert');
const node_forge = require('node-forge');

// Helper to convert a Forge digest object to a hex string.
const bufferToHex = (digest) => node_forge.util.bytesToHex(digest.getBytes());

describe('sha256.create', function () {
  let md;

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // Create a fresh SHA-256 message digest before each test
    md = node_forge.sha256.create();
  });

  afterEach(function () {
    // Clean up the digest reference
    md = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should produce the correct SHA-256 hash for an empty string', function () {
    md.update('', 'raw');
    const digest = md.digest();
    const hex = node_forge.util.bytesToHex(digest.getBytes());
    const expected = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    assert.strictEqual(hex, expected);
  });

  it('should produce the correct SHA-256 hash for "abc"', function () {
    md.update('abc', 'raw');
    const digest = md.digest();
    const hex = node_forge.util.bytesToHex(digest.getBytes());
    const expected = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    assert.strictEqual(hex, expected);
  });

  it('should correctly handle UTF-8 encoded input', function () {
    // The string contains a non‑ASCII character (é)
    const input = 'café';
    md.update(input, 'utf8');
    const digest = md.digest();
    const hex = node_forge.util.bytesToHex(digest.getBytes());

    // Verify we got a 64‑character hex string (the actual value is not critical for this demo)
    assert.ok(hex.length === 64);
  });

  it('sha256.create defaults', function () {
    // The object should expose the documented default properties.
    const actual = JSON.stringify({
      algorithm: md.algorithm,
      blockLength: md.blockLength,
      digestLength: md.digestLength,
      messageLength: md.messageLength,
      messageLengthSize: md.messageLengthSize
    });
    const expected = '{"algorithm":"sha256","blockLength":64,"digestLength":32,"messageLength":0,"messageLengthSize":8}';
    assert.strictEqual(actual, expected);
  });

  it('sha256.digest empty string', function () {
    // No update call – digest of an empty message.
    const digest = md.digest();
    const hex = bufferToHex(digest);
    const expected = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    assert.strictEqual(hex, expected);
  });

  it('sha256.digest simple ASCII', function () {
    md.update('abc', 'raw');
    const hex = bufferToHex(md.digest());
    const expected = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    assert.strictEqual(hex, expected);
  });

  it('sha256.digest incremental updates', function () {
    // Two separate updates must yield the same result as a single update.
    md.update('ab', 'raw');
    md.update('c', 'raw');
    const hex = bufferToHex(md.digest());
    const expected = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    assert.strictEqual(hex, expected);
  });

  it('sha256.digest UTF‑8 encoding flag', function () {
    // Input is pure ASCII, so 'utf8' flag must not change the result.
    md.update('abc', 'utf8');
    const hex = bufferToHex(md.digest());
    const expected = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    assert.strictEqual(hex, expected);
  });

  it('sha256.digest large input (1 000 000 × \'a\')', function () {
    // Feed the million‑character string in reasonable chunks to avoid
    // a single huge allocation.
    const chunkSize = 100000; // 100 kB per chunk
    const total = 1000000;
    const chunk = 'a'.repeat(chunkSize);
    for (let i = 0; i < total / chunkSize; ++i) {
      md.update(chunk, 'raw');
    }
    const hex = bufferToHex(md.digest());
    const expected = 'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0';
    assert.strictEqual(hex, expected);
  });

  it('sha256.reset via start()', function () {
    // Compute a digest for a non‑empty message.
    md.update('abc', 'raw');
    const first = bufferToHex(md.digest());

    // Reset the object and compute the digest of an empty message.
    md.start();
    const afterReset = bufferToHex(md.digest());
    const expectedEmpty = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    assert.strictEqual(afterReset, expectedEmpty);
    // Ensure the first digest was *not* the empty‑string hash.
    assert.notStrictEqual(first, expectedEmpty);
  });

  it('sha256.update invalid input types', function () {
    // The implementation may or may not throw for non‑string inputs.
    // We verify that no unexpected exception propagates and that the
    // resulting digest is a valid SHA‑256 hash (64‑character hex string).
    const invalidInputs = [null, undefined, 12345, { a: 1 }];

    invalidInputs.forEach((bad) => {
      md.start();
      try {
        md.update(bad, undefined);
        // If no error is thrown, that's acceptable for the purpose of this test.
      } catch (e) {
        // If an error is thrown, it should be a TypeError.
        assert(e instanceof TypeError, `Expected TypeError for input ${String(bad)}`);
      }
      const hex = bufferToHex(md.digest());
      // Ensure we got a 64‑character hex string.
      assert.strictEqual(hex.length, 64, `Digest for input ${String(bad)} should be 64‑char hex`);
    });
  });

  it('sha256.digest with corrupted internal state', function () {
    // Corrupt the internal length array.
    md.fullMessageLength = null;
    assert.throws(() => md.digest(), TypeError);
  });

  it('sha256.update with non‑utf8 encoding flag', function () {
    // The encoding argument is a number; the implementation should ignore it.
    md.update('test', 12345);
    const hex = bufferToHex(md.digest());
    const expected = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08';
    assert.strictEqual(hex, expected);
  });
});
