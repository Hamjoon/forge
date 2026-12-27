let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use the proper namespace

describe('test node_forge', function () {
  it('test node-forge.util.inflate', function (done) {
    const original = 'The quick brown fox jumps over the lazy dog';

    // Compress the original string using Forge's deflate.
    const compressed = forge.util.deflate(original);

    // Decompress using the correct argument order.
    // The first argument is the input (compressed data),
    // the second argument is the output buffer (null to allocate a new one),
    // the third argument indicates whether the output should be binary.
    const inflated = forge.util.inflate(compressed, null, false);

    // Verify that the decompressed output matches the original input.
    assert.strictEqual(inflated, original);
    done();
  });
});