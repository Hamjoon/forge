let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.encode64', function(done) {
    // Helper to compute expected base64 using Node's Buffer
    const expectedBase64 = (str) => Buffer.from(str, 'binary').toString('base64');

    // Test vectors
    const vectors = [
      {input: '', maxline: undefined},
      {input: 'any carnal pleasure.', maxline: undefined},
      {input: 'any carnal pleasure', maxline: undefined},
      {input: 'any carnal pleasur', maxline: undefined},
      {input: 'any carnal pleas', maxline: undefined},
      // same strings with a maxline to test line‑breaking
      {input: 'any carnal pleasure.', maxline: 8},
      {input: 'any carnal pleasure', maxline: 8},
      {input: 'any carnal pleasur', maxline: 8},
    ];

    vectors.forEach(v => {
      const {input, maxline} = v;
      const actual = node_forge.util.encode64(input, maxline);
      const base64 = expectedBase64(input);

      // Build the expected output when maxline is supplied
      const expected = (typeof maxline === 'number')
        ? base64.match(new RegExp(`.{1,${maxline}}`, 'g')).join('\r\n')
        : base64;

      assert.strictEqual(actual, expected, `Failed for input="${input}" maxline=${maxline}`);
    });

    // Additional edge case: verify that a trailing newline is NOT added
    const longStr = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const max = 10;
    const encoded = node_forge.util.encode64(longStr, max);
    const expectedChunks = expectedBase64(longStr).match(new RegExp(`.{1,${max}}`, 'g'));
    const expectedWithBreaks = expectedChunks.join('\r\n');
    assert.strictEqual(encoded, expectedWithBreaks, 'Line breaking did not match expected format');

    done();
  });
});