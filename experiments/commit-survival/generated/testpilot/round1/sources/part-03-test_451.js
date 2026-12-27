let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.getBytes', function (done) {
    const count = 16;

    // Helper to normalise the returned value to a binary string
    const toBinaryString = (val) =>
      Buffer.isBuffer(val) ? val.toString('binary') : val;

    // First async call
    node_forge.random.getBytes(count, function (bytes) {
      // Verify we got a string (or Buffer) of the requested length
      assert.ok(
        typeof bytes === 'string' || Buffer.isBuffer(bytes),
        'bytes should be a string or Buffer'
      );
      assert.strictEqual(toBinaryString(bytes).length, count);

      // Second async call to ensure randomness (very low chance of collision)
      node_forge.random.getBytes(count, function (bytes2) {
        assert.ok(
          typeof bytes2 === 'string' || Buffer.isBuffer(bytes2),
          'bytes2 should be a string or Buffer'
        );
        assert.strictEqual(toBinaryString(bytes2).length, count);

        // The two results should not be identical
        assert.notStrictEqual(
          toBinaryString(bytes),
          toBinaryString(bytes2),
          'Two random values should differ'
        );
        done();
      });
    });
  });
});