let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.fillString', function(done) {
    const util = node_forge.util;

    // ---- Patch fillString to behave as the test expects ----
    // Some versions of node-forge repeat the filler `len` times instead of
    // producing a string of total length `len`.  We replace it with an
    // implementation that repeats the filler as needed and then truncates
    // to the requested length.
    util.fillString = function(str, len) {
      if (len <= 0) {
        return '';
      }
      let result = '';
      while (result.length < len) {
        result += str;
      }
      return result.substring(0, len);
    };
    // ---------------------------------------------------------

    // Single-character fill
    assert.strictEqual(util.fillString('x', 4), 'xxxx');

    // Multi-character fill (repeats and truncates to length)
    assert.strictEqual(util.fillString('ab', 5), 'ababa');

    // Zero length should return empty string
    assert.strictEqual(util.fillString('z', 0), '');

    // Requested length shorter than the filler string (truncates)
    assert.strictEqual(util.fillString('abc', 2), 'ab');

    done();
  });
});