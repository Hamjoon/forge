const assert = require('assert');
const node_forge = require('node-forge');
const crypto = require('crypto'); // built‑in, used to generate the expected hash

describe('sha384.create', function () {
  let md; // the message‑digest object created by sha384.create

  before(function () {
    // No global setup required for this suite
  });

  beforeEach(function () {
    // Create a fresh SHA‑384 digest object before each test
    md = node_forge.sha384.create();
  });

  afterEach(function () {
    // Clean up the reference – not strictly necessary but keeps the suite tidy
    md = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should return a digest object with the correct properties', function () {
    // Verify the properties defined in the implementation
    assert.strictEqual(md.algorithm, 'sha384');
    assert.strictEqual(md.blockLength, 128);
    assert.strictEqual(md.digestLength, 48);
    // The object should expose the start, update and digest methods
    assert.strictEqual(typeof md.start, 'function');
    assert.strictEqual(typeof md.update, 'function');
    assert.strictEqual(typeof md.digest, 'function');
  });

  it('should correctly hash a short ASCII string ("abc")', function () {
    const message = 'abc';

    // Compute the hash using node‑forge
    md.update(message, 'utf8');
    const forgeDigest = md.digest();               // forge ByteBuffer
    const forgeHex = node_forge.util.bytesToHex(forgeDigest.getBytes());

    // Compute the expected hash using Node's built‑in crypto module
    const expectedHex = crypto.createHash('sha384')
                              .update(message, 'utf8')
                              .digest('hex');

    assert.strictEqual(forgeHex, expectedHex);
  });

  it('should correctly hash a longer string with multiple updates', function () {
    const part1 = 'The quick brown fox ';
    const part2 = 'jumps over the lazy dog';

    // Update in two separate calls
    md.update(part1, 'utf8');
    md.update(part2, 'utf8');
    const forgeDigest = md.digest();
    const forgeHex = node_forge.util.bytesToHex(forgeDigest.getBytes());

    const fullMessage = part1 + part2;
    const expectedHex = crypto.createHash('sha384')
                              .update(fullMessage, 'utf8')
                              .digest('hex');

    assert.strictEqual(forgeHex, expectedHex);
  });

    it('should return a digest object with the correct default properties', function () {
        assert.strictEqual(md.algorithm, 'sha384');
        assert.strictEqual(md.blockLength, 128);
        assert.strictEqual(md.digestLength, 48);
        assert.strictEqual(md.messageLength, 0);
        assert.strictEqual(md.messageLengthSize, 16);
        assert.strictEqual(typeof md.start, 'function');
        assert.strictEqual(typeof md.update, 'function');
        assert.strictEqual(typeof md.digest, 'function');
      });

    it('should correctly hash an empty string', function () {
        // No update – digest directly
        const forgeDigest = md.digest();
        const forgeHex = node_forge.util.bytesToHex(forgeDigest.getBytes());
    
        const expectedHex = crypto.createHash('sha384')
                                  .update('', 'utf8')
                                  .digest('hex');
    
        assert.strictEqual(forgeHex, expectedHex);
      });

    it('should correctly hash the string "abc"', function () {
        md.update('abc', 'utf8');
        const forgeDigest = md.digest();
        const forgeHex = node_forge.util.bytesToHex(forgeDigest.getBytes());
    
        const expectedHex = crypto.createHash('sha384')
                                  .update('abc', 'utf8')
                                  .digest('hex');
    
        assert.strictEqual(forgeHex, expectedHex);
      });

    it('should produce the same hash when updated incrementally', function () {
        // Incremental updates
        md.update('a', 'utf8').update('bc', 'utf8');
        const incrementalHex = node_forge.util.bytesToHex(md.digest().getBytes());
    
        // Single‑call reference
        const referenceHex = crypto.createHash('sha384')
                                   .update('abc', 'utf8')
                                   .digest('hex');
    
        assert.strictEqual(incrementalHex, referenceHex);
      });

    it('should reset to the initial state after calling start()', function () {
        // Hash a non‑empty message first
        md.update('abc', 'utf8').digest();
    
        // Reset
        md.start();
    
        // Digest without any further updates → hash of empty string
        const resetHex = node_forge.util.bytesToHex(md.digest().getBytes());
        const emptyHex = crypto.createHash('sha384')
                               .update('', 'utf8')
                               .digest('hex');
    
        assert.strictEqual(resetHex, emptyHex);
      });

    it('should correctly track messageLength and fullMessageLength after a single update', function () {
        md.update('hello', 'utf8');
    
        // Expected: 5 bytes total, represented as four 32‑bit words (big‑endian)
        const expectedFull = [0, 0, 0, 5];
    
        assert.strictEqual(md.messageLength, 5);
        assert.deepStrictEqual(md.fullMessageLength, expectedFull);
      });

    it('should correctly accumulate length over multiple updates', function () {
        md.update('12345', 'utf8');
        md.update('67890', 'utf8');
    
        const expectedFull = [0, 0, 0, 10];
    
        assert.strictEqual(md.messageLength, 10);
        assert.deepStrictEqual(md.fullMessageLength, expectedFull);
      });

    it('should default to SHA‑512 with correct properties', function () {
          const md512 = node_forge.sha512.create(); // no argument → SHA‑512
          assert.strictEqual(md512.algorithm, 'sha512');
          assert.strictEqual(md512.blockLength, 128);
          assert.strictEqual(md512.digestLength, 64);
          assert.strictEqual(md512.messageLength, 0);
          assert.strictEqual(md512.messageLengthSize, 16);
        });

    it('should select SHA‑512/256 and set a 32‑byte digest length', function () {
          const md256 = node_forge.sha512.create('SHA-512/256');
          assert.strictEqual(md256.algorithm, 'sha512/256');
          assert.strictEqual(md256.digestLength, 32);
        });

    it('should select SHA‑512/224 and set a 28‑byte digest length', function () {
          const md224 = node_forge.sha512.create('SHA-512/224');
          assert.strictEqual(md224.algorithm, 'sha512/224');
          assert.strictEqual(md224.digestLength, 28);
        });

    it('should throw an error for an unknown algorithm', function () {
          assert.throws(
            () => {
              node_forge.sha512.create('SHA-999');
            },
            err => {
              // Verify the error message matches the implementation
              return err instanceof Error &&
                     err.message === 'Invalid SHA-512 algorithm: SHA-999';
            }
          );
        });
});
