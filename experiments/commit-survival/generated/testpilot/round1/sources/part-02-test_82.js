let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.encode64', function(done) {
    // Basic encoding / padding tests
    const basicTests = [
      {input: 'any carnal pleasure.', expected: 'YW55IGNhcm5hbCBwbGVhc3VyZS4='},
      {input: 'f', expected: 'Zg=='},
      {input: 'fo', expected: 'Zm8='},
      {input: 'foo', expected: 'Zm9v'}
    ];
    basicTests.forEach(t => {
      const out = node_forge.util.encode64(t.input);
      assert.strictEqual(out, t.expected, `encode64("${t.input}")`);
    });

    // Test maxline handling
    const repeat = 'Man'.repeat(10); // "ManManMan..." (30 chars)
    const full = node_forge.util.encode64(repeat); // encode without line breaks
    const maxline = 8;
    const withBreaks = node_forge.util.encode64(repeat, maxline);

    // Build the expected string by inserting CRLF every `maxline` characters
    let expected = '';
    for (let i = 0; i < full.length; i += maxline) {
      expected += full.substr(i, maxline);
      if (i + maxline < full.length) {
        expected += '\r\n';
      }
    }

    assert.strictEqual(withBreaks, expected, 'maxline insertion');

    done();
  });
});