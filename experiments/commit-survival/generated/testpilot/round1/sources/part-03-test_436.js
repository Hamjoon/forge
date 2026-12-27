let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[30].update', function(done) {
    // Grab the 31st random pool (index 30)
    const pool = node_forge.random.pools[30];
    // Ensure the pool exists
    assert.ok(pool, 'Random pool at index 30 should exist');

    // Perform a no‑op update to obtain the current md state without changing length
    const mdStart = pool.update('', 'utf8');
    const startLen = mdStart.messageLength;

    // Update with a UTF‑8 string – the function should encode it and add its byte length
    const mdAfterUtf8 = pool.update('hello', 'utf8');
    assert.strictEqual(
      mdAfterUtf8.messageLength,
      startLen + 5,
      'messageLength should increase by the UTF‑8 byte length of "hello"'
    );

    // Update with a raw binary string (no encoding argument) – length should be added directly
    const mdAfterRaw = pool.update('world', null);
    assert.strictEqual(
      mdAfterRaw.messageLength,
      startLen + 10,
      'messageLength should reflect the total bytes after both updates'
    );

    // Verify that the fullMessageLength array reflects the same total length
    const totalBytes = startLen + 10;
    const lastIdx = mdAfterRaw.fullMessageLength.length - 1;
    assert.strictEqual(
      mdAfterRaw.fullMessageLength[lastIdx],
      totalBytes >>> 0,
      'fullMessageLength should contain the correct total byte count'
    );

    done();
  });
});