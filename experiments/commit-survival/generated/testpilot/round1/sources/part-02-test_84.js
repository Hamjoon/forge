let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.encode64', function (done) {
    // -----------------------------------------------------------------
    // 1. Simple round‑trip test
    // -----------------------------------------------------------------
    const original = 'Hello, 🌍! This is a test string with binary \x00\x01\x02\xff.';

    // node‑forge works with *binary* strings (each char = a byte).
    // Convert the UTF‑8 string to a binary string first.
    const originalBinary = Buffer.from(original, 'utf8').toString('binary');

    // Encode / decode using forge
    const encoded = node_forge.util.encode64(originalBinary);
    const decodedBinary = node_forge.util.decode64(encoded);

    // Convert the decoded binary string back to a UTF‑8 string for comparison
    const decoded = Buffer.from(decodedBinary, 'binary').toString('utf8');

    assert.strictEqual(
      decoded,
      original,
      'decode64 should return the original string'
    );

    // -----------------------------------------------------------------
    // 2. Verify that the output matches Node's Buffer base64 implementation
    // -----------------------------------------------------------------
    const expected = Buffer.from(original, 'utf8').toString('base64');
    assert.strictEqual(
      encoded,
      expected,
      'forge.encode64 should match Buffer base64 output'
    );

    // -----------------------------------------------------------------
    // 3. Test the maxline option – line breaks should be inserted every N characters
    // -----------------------------------------------------------------
    const maxline = 8; // small value to make testing easy
    const encodedWithLines = node_forge.util.encode64(originalBinary, maxline);

    // Split on newline to get the individual lines
    const lines = encodedWithLines.spl    })
})