const assert = require('assert');
const node_forge = require('node-forge');

describe('md.sha512/224.create', function () {
  // the digest instance that will be used in each test
  let md224 = null;

  // Runs once before all tests in this suite
  before(function () {
    // No global setup required for node-forge
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh digest object for SHA‑512/224
    md224 = node_forge.md['sha512/224'].create();
  });

  // Runs after each individual test
  afterEach(function () {
    // Release reference – helps the garbage collector
    md224 = null;
  });

  // Runs once after all tests have finished
  after(function () {
    // No teardown needed
  });

  it('should return a digest object with correct properties', function () {
    // The algorithm name is as defined by node‑forge (includes slash)
    assert.strictEqual(md224.algorithm, 'sha512/224');
    // Block size for SHA‑512 family is 128 bytes
    assert.strictEqual(md224.blockLength, 128);
    // Digest length for SHA‑512/224 is 28 bytes
    assert.strictEqual(md224.digestLength, 28);
    // The object should expose the required methods
    assert.strictEqual(typeof md224.start, 'function');
    assert.strictEqual(typeof md224.update, 'function');
    assert.strictEqual(typeof md224.digest, 'function');
  });

  it('should correctly hash the string "abc"', function () {
    // Known SHA‑512/224 hash for "abc"
    const expectedHex = '4634270f707b6a54daae7530460842e20e37ed265ceee9a43e8924aa';
    // Feed the message (utf8 encoding) and obtain the digest
    const result = md224.update('abc', 'utf8').digest();
    // Convert the resulting byte buffer to a hex string
    const resultHex = result.toHex();
    assert.strictEqual(resultHex, expectedHex);
  });

  it('should allow multiple updates before digest', function () {
    const expectedHex = '4634270f707b6a54daae7530460842e20e37ed265ceee9a43e8924aa';
    // Split the input into two parts to test incremental updates
    md224.update('ab', 'utf8');
    md224.update('c', 'utf8');
    const resultHex = md224.digest().toHex();
    assert.strictEqual(resultHex, expectedHex);
  });

  it('should reset correctly when start() is called again', function () {
    const expectedHex = '4634270f707b6a54daae7530460842e20e37ed265ceee9a43e8924aa';
    md224.update('abc', 'utf8');
    const firstDigest = md224.digest().toHex();
    assert.strictEqual(firstDigest, expectedHex);

    // Reset the digest object
    md224.start();
    // After reset, hashing the same data should yield the same result
    const secondDigest = md224.update('abc', 'utf8').digest().toHex();
    assert.strictEqual(secondDigest, expectedHex);
  });

  it('should default to SHA‑512 when no algorithm is supplied', function () {
    const md = node_forge.md.sha512.create(); // default
    assert.strictEqual(md.algorithm, 'sha512');
    assert.strictEqual(md.digestLength, 64);
    assert.strictEqual(md.blockLength, 128);
    assert.strictEqual(md.messageLength, 0);
    // messageLengthSize corresponds to the size of the 64‑bit counter (16 bytes)
    assert.strictEqual(md.messageLengthSize, 16);
  });

  it('should create a SHA‑384 digest with proper properties', function () {
    const md = node_forge.md.sha384.create();
    assert.strictEqual(md.algorithm, 'sha384');
    assert.strictEqual(md.digestLength, 48);
    assert.strictEqual(md.blockLength, 128);
    assert.strictEqual(md.messageLength, 0);
    assert.strictEqual(md.messageLengthSize, 16);
  });

  it('should throw for an unknown algorithm name', function () {
    assert.throws(
      () => node_forge.md.sha512.create('SHA-999'),
      err => err instanceof Error &&
             err.message === 'Invalid SHA-512 algorithm: SHA-999'
    );
  });

  it('should count UTF‑8 bytes correctly', function () {
    // "ä" becomes two UTF‑8 bytes (0xC3 0xA4)
    md224.update('ä', 'utf8');
    assert.strictEqual(md224.messageLength, 2);
    // fullMessageLength is an array of 4 32‑bit words; the low‑order word is the last element
    const lowWord = md224.fullMessageLength[md224.fullMessageLength.length - 1];
    assert.strictEqual(lowWord, 2);
  });

  it('should correctly carry when the low 32‑bit word overflows', function () {
    // Initialise a SHA‑512 digest
    const md = node_forge.md.sha512.create();

    // Manually set the low 32‑bit word to 0xFFFFFFFF (max)
    // The length array has 4 words; the least‑significant word is the last element.
    md.fullMessageLength = [0, 0, 0, 0xFFFFFFFF];
    md.messageLength = 0xFFFFFFFF;

    // Adding a single byte should cause a carry into the next word.
    md.update('a', 'raw');

    // After the update the low word must be 0 and the next word must be 1.
    assert.strictEqual(md.fullMessageLength[3], 0);
    assert.strictEqual(md.fullMessageLength[2], 1);
  });

  it('should zero messageLength and fullMessageLength after start()', function () {
    const md = node_forge.md['sha512/224'].create();
    md.update('test', 'raw');
    md.start(); // reset

    assert.strictEqual(md.messageLength, 0);
    // fullMessageLength should be an array of sixteen 0‑words (16 × 32‑bit)
    const expected = new Array(md.fullMessageLength.length).fill(0);
    assert.deepStrictEqual(md.fullMessageLength, expected);
  });

  it('should leave counters unchanged after updating with empty string', function () {
    const md = node_forge.md['sha512/224'].create();
    md.update('', 'raw');
    assert.strictEqual(md.messageLength, 0);
    // Sum of all 32‑bit words should be zero
    const total = md.fullMessageLength.reduce((a, w) => a + w, 0);
    assert.strictEqual(total, 0);
  });

  it('should reject lower‑case algorithm identifiers', function () {
    assert.throws(
      () => node_forge.md.sha512.create('sha-512/224'),
      err => err instanceof Error &&
             err.message === 'Invalid SHA-512 algorithm: sha-512/224'
    );
  });
});
