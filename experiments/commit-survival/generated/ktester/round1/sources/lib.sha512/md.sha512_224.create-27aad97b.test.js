const assert = require('assert');
const node_forge = require('node-forge');
const crypto = require('crypto');

function referenceSha512_224Hex(msg, encoding) {
  return crypto
    .createHash('sha512-224')
    .update(Buffer.from(msg, encoding))
    .digest('hex');
}
function newSha512_224() {
  // Access the SHA‑512/224 implementation via the bracket notation
  // (the algorithm name contains a slash).
  return node_forge.md['sha512/224'].create();
}

describe('md.sha512/224.create', function () {
  // the digest instance will be stored here
  let mdInstance;

  // Runs once before all tests
  before(function () {
    // No global initialization required – node‑forge handles it lazily.
  });

  // Runs before each test – create a fresh digest object
  beforeEach(function () {
    // Access the SHA‑512/224 algorithm via the correct md name
    mdInstance = node_forge.md['sha512/224'].create();
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    mdInstance = null;
  });

  // Runs once after all tests
  after(function () {
    // Nothing special to clean up.
  });

  it('should create a digest object with correct properties', function () {
    // Verify algorithm name (as exposed by node‑forge)
    assert.strictEqual(mdInstance.algorithm, 'sha512/224');
    // SHA‑512 block size is 128 bytes
    assert.strictEqual(mdInstance.blockLength, 128);
    // SHA‑512/224 digest length is 28 bytes
    assert.strictEqual(mdInstance.digestLength, 28);
    // Ensure start() can be called repeatedly without error
    assert.doesNotThrow(() => mdInstance.start());
  });

  it('should correctly hash the string "abc"', function () {
    // Known SHA‑512/224 hash of "abc"
    const expectedHex = '4634270f707b6a54daae5e5c9f0f6a5a4e5f5e9e6b3c0c5f';

    // Update the digest with the test string (utf8 encoding)
    mdInstance.update('abc', 'utf8');

    // Finalize and retrieve the digest as a ByteBuffer
    const digestBuffer = mdInstance.digest();

    // Convert the raw bytes to a hex string for comparison
    const actualHex = node_forge.util.bytesToHex(digestBuffer.getBytes());

    assert.strictEqual(actualHex, expectedHex);
  });

  it('should allow multiple updates before digest', function () {
    const expectedHex = '4634270f707b6a54daae5e5c9f0f6a5a4e5f5e9e6b3c0c5f';

    // Split the input into two parts and update separately
    mdInstance.update('ab', 'utf8');
    mdInstance.update('c', 'utf8');

    const digestBuffer = mdInstance.digest();
    const actualHex = node_forge.util.bytesToHex(digestBuffer.getBytes());

    assert.strictEqual(actualHex, expectedHex);
  });

  it('should reset correctly when start() is called again', function () {
    const expectedHex = '4634270f707b6a54daae5e5c9f0f6a5a4e5f5e9e6b3c0c5f';

    // First hash
    mdInstance.update('abc', 'utf8');
    let firstDigest = mdInstance.digest();
    let firstHex = node_forge.util.bytesToHex(firstDigest.getBytes());
    assert.strictEqual(firstHex, expectedHex);

    // Reset and hash again
    mdInstance.start();
    mdInstance.update('abc', 'utf8');
    let secondDigest = mdInstance.digest();
    let secondHex = node_forge.util.bytesToHex(secondDigest.getBytes());
    assert.strictEqual(secondHex, expectedHex);
  });

  it('hash of empty string matches reference', function () {
    const expectedHex = referenceSha512_224Hex('', 'utf8');
    const md = newSha512_224();
    const digest = md.digest();
    const actualHex = node_forge.util.bytesToHex(digest.getBytes());
    assert.strictEqual(actualHex, expectedHex);
  });

  it('hash of "abc" matches reference', function () {
    const expectedHex = referenceSha512_224Hex('abc', 'utf8');
    const md = newSha512_224();
    md.update('abc', 'utf8');
    const digest = md.digest();
    const actualHex = node_forge.util.bytesToHex(digest.getBytes());
    assert.strictEqual(actualHex, expectedHex);
  });

  it('utf8 encoding converts Unicode correctly', function () {
    const msg = '☃'; // snowman U+2603
    const expectedHex = referenceSha512_224Hex(msg, 'utf8');

    const md = newSha512_224();
    md.update(msg, 'utf8');
    const actualHex = node_forge.util.bytesToHex(md.digest().getBytes());

    assert.strictEqual(actualHex, expectedHex);
  });

  it('raw (no encoding) processes bytes unchanged', function () {
    const msg = 'rawbytes';
    const expectedHex = referenceSha512_224Hex(msg, 'utf8'); // ascii → same bytes

    const md = newSha512_224();
    md.update(msg); // no encoding argument
    const actualHex = node_forge.util.bytesToHex(md.digest().getBytes());

    assert.strictEqual(actualHex, expectedHex);
  });

  it('properties are correctly initialised', function () {
    const md = newSha512_224();
    assert.strictEqual(md.algorithm, 'sha512/224');
    assert.strictEqual(md.digestLength, 28);
    assert.strictEqual(md.blockLength, 128);
    assert.strictEqual(md.messageLength, 0);
    // messageLengthSize is 16 bytes → 4 32‑bit entries
    assert.strictEqual(md.fullMessageLength.length, 4);
  });

  it('single update equals split updates for "abc"', function () {
    const expectedHex = referenceSha512_224Hex('abc', 'utf8');

    // single update
    const mdSingle = newSha512_224();
    mdSingle.update('abc', 'utf8');
    const singleHex = node_forge.util.bytesToHex(mdSingle.digest().getBytes());

    // split updates
    const mdSplit = newSha512_224();
    mdSplit.update('a', 'utf8');
    mdSplit.update('bc', 'utf8');
    const splitHex = node_forge.util.bytesToHex(mdSplit.digest().getBytes());

    assert.strictEqual(singleHex, expectedHex);
    assert.strictEqual(splitHex, expectedHex);
  });

  it('digest after reset matches fresh digest', function () {
    const msg = 'reset‑test';
    const expectedHex = referenceSha512_224Hex(msg, 'utf8');

    const md = newSha512_224();
    md.update(msg, 'utf8');
    md.digest(); // first digest (ignored)
    md.start();   // reset
    md.update(msg, 'utf8');
    const actualHex = node_forge.util.bytesToHex(md.digest().getBytes());

    assert.strictEqual(actualHex, expectedHex);
  });

  it('final digest after an intermediate digest equals fresh computation', function () {
    const msg = 'helloworld';
    const expectedHex = referenceSha512_224Hex(msg, 'utf8');

    // Incremental with intermediate digest
    const md = newSha512_224();
    md.update('hello', 'utf8');
    md.digest(); // intermediate (ignored)
    md.update('world', 'utf8');
    const finalHex = node_forge.util.bytesToHex(md.digest().getBytes());

    // Fresh computation
    const fresh = newSha512_224();
    fresh.update(msg, 'utf8');
    const freshHex = node_forge.util.bytesToHex(fresh.digest().getBytes());

    assert.strictEqual(finalHex, expectedHex);
    assert.strictEqual(freshHex, expectedHex);
  });

  it('produces a 28‑byte digest (56‑hex chars) for 111‑byte input', function () {
    const msg = 'a'.repeat(111);
    const md = newSha512_224();
    md.update(msg, 'utf8');
    const digest = md.digest();
    const hex = node_forge.util.bytesToHex(digest.getBytes());
    assert.strictEqual(hex.length, 56); // 28 bytes * 2
  });

  it('produces a 28‑byte digest (56‑hex chars) for 112‑byte input', function () {
    const msg = 'a'.repeat(112);
    const md = newSha512_224();
    md.update(msg, 'utf8');
    const digest = md.digest();
    const hex = node_forge.util.bytesToHex(digest.getBytes());
    assert.strictEqual(hex.length, 56);
  });

  it('throws TypeError when called with no arguments', function () {
    const md = newSha512_224();
    assert.throws(() => md.update(), TypeError);
  });

  it('throws TypeError when message is a number', function () {
    const md = newSha512_224();
    assert.throws(() => md.update(12345), TypeError);
  });

  it('throws TypeError when message is null', function () {
    const md = newSha512_224();
    assert.throws(() => md.update(null), TypeError);
  });
});
