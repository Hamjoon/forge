/**
 * Mocha test suite for the `node-forge/lib/random` module.
 *
 * The tests cover the public API exported by the module:
 *   - getBytes(count, [callback])
 *   - getBytesSync(count)
 *   - createInstance()
 *
 * They exercise typical usage, edge‑cases (zero / negative length) and
 * error handling (invalid argument types).  Only Node's built‑in `assert`
 * module and the `node‑forge` package itself are used.
 */

const assert = require('assert');
const random = require('node-forge/lib/random');

describe('node‑forge random module', function () {
  /* ---------------------------------------------------------------------- */
  /* getBytes --------------------------------------------------------------- */
  /* ---------------------------------------------------------------------- */
  describe('#getBytes', function () {
    it('should return a string of the requested length (synchronous call)', function () {
      const length = 16;
      const result = random.getBytes(length);
      assert.strictEqual(typeof result, 'string');
      assert.strictEqual(result.length, length);
    });

    it('should invoke the callback with (null, bytes) when a callback is supplied', function (done) {
      const length = 8;
      random.getBytes(length, function (err, result) {
        try {
          // No error should be reported
          assert.ifError(err);
          // Result must be a string of the correct length
          assert.strictEqual(typeof result, 'string');
          assert.strictEqual(result.length, length);
          done();
        } catch (e) {
          done(e);
        }
      });
    });

    it('should return an empty string when count is zero', function () {
      const result = random.getBytes(0);
      assert.strictEqual(result, '');
    });

    it('should return an empty string when count is negative', function () {
      const result = random.getBytes(-5);
      assert.strictEqual(result, '');
    });

    it('should throw a TypeError when the count argument is not a number', function () {
      assert.throws(() => random.getBytes('not‑a‑number'), TypeError);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* getBytesSync ----------------------------------------------------------- */
  /* ---------------------------------------------------------------------- */
  describe('#getBytesSync', function () {
    it('should return a string of the requested length', function () {
      const length = 32;
      const result = random.getBytesSync(length);
      assert.strictEqual(typeof result, 'string');
      assert.strictEqual(result.length, length);
    });

    it('should return an empty string when count is zero', function () {
      const result = random.getBytesSync(0);
      assert.strictEqual(result, '');
    });

    it('should return an empty string when count is negative', function () {
      const result = random.getBytesSync(-10);
      assert.strictEqual(result, '');
    });

    it('should throw a TypeError when the count argument is not a number', function () {
      assert.throws(() => random.getBytesSync({}), TypeError);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* createInstance --------------------------------------------------------- */
  /* ---------------------------------------------------------------------- */
  describe('#createInstance', function () {
    it('should create a new, independent PRNG instance', function () {
      const defaultInstance = random;               // the module’s default PRNG
      const newInstance = random.createInstance();  // a fresh PRNG

      // The two objects must be distinct
      assert.notStrictEqual(defaultInstance, newInstance);

      // Both instances must expose the same public methods
      ['getBytes', 'getBytesSync', 'createInstance'].forEach((method) => {
        assert.strictEqual(typeof defaultInstance[method], 'function');
        assert.strictEqual(typeof newInstance[method], 'function');
      });

      // The two instances should generate different byte streams
      const len = 12;
      const bytesFromDefault = defaultInstance.getBytesSync(len);
      const bytesFromNew = newInstance.getBytesSync(len);
      assert.strictEqual(bytesFromDefault.length, len);
      assert.strictEqual(bytesFromNew.length, len);
      // With overwhelming probability the two strings differ
      assert.notStrictEqual(bytesFromDefault, bytesFromNew);
    });

    it('new instance should work with asynchronous getBytes', function (done) {
      const prng = random.createInstance();
      const len = 5;
      prng.getBytes(len, function (err, bytes) {
        try {
          assert.ifError(err);
          assert.strictEqual(typeof bytes, 'string');
          assert.strictEqual(bytes.length, len);
          done();
        } catch (e) {
          done(e);
        }
      });
    });
  });
});
