let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.getBytes', function(done) {
    // request 32 random bytes asynchronously
    const byteCount = 32;

    // first call
    node_forge.random.getBytes(byteCount, function(err1, bytes1) {
      try {
        assert.ifError(err1, 'First call should not produce an error');
        assert.strictEqual(typeof bytes1, 'string', 'Returned value should be a string');
        assert.strictEqual(bytes1.length, byteCount, `Returned string should be ${byteCount} bytes long`);
      } catch (e) {
        return done(e);
      }

      // second call to ensure randomness (very low chance of equality)
      node_forge.random.getBytes(byteCount, function(err2, bytes2) {
        try {
          assert.ifError(err2, 'Second call should not produce an error');
          assert.strictEqual(typeof bytes2, 'string', 'Returned value should be a string');
          assert.strictEqual(bytes2.length, byteCount, `Returned string should be ${byteCount} bytes long`);
          // The two results should differ; if they are equal, something is wrong (extremely unlikely)
          assert.notStrictEqual(bytes1, bytes2, 'Two consecutive random outputs should not be identical');
          done();
        } catch (e) {
          done(e);
        }
      });
    });
  });
});