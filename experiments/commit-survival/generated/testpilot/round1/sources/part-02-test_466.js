let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[31].update', function(done) {
    // Grab the pool instance
    const pool = node_forge.random.pools[31];

    // Preserve original state so we can compute deltas
    const originalMessageLength = pool.messageLength || 0;
    const originalFullMessageLength = (pool.fullMessageLength || []).slice();

    // Test 1: UTF‑8 encoding – the function should encode the string to UTF‑8 bytes
    const utf8Msg = 'éß𐍈'; // contains multibyte characters
    const utf8ByteLen = Buffer.byteLength(utf8Msg, 'utf8'); // expected byte length

    const ret1 = pool.update(utf8Msg, 'utf8');
    // The method should return the same object (the hash/MD instance)
    assert.strictEqual(ret1, pool, 'update should return the pool object');

    // Message length should have increased by the UTF‑8 byte length
    assert.strictEqual(
      pool.messageLength,
      originalMessageLength + utf8ByteLen,
      'messageLength should be increased by UTF‑8 byte length'
    );

    // Full message length is a 64‑bit counter stored as two 32‑bit words.
    // For small increments it should be [0, totalLength].
    const expectedFullLength = [0, originalMessageLength + utf8ByteLen];
    assert.deepStrictEqual(
      pool.fullMessageLength,
      expectedFullLength,
      'fullMessageLength should reflect the total byte count'
    );

    // Test 2: No encoding argument – the function should treat the string as raw bytes
    const rawMsg = '\x00\x01\x02\x03';
    const rawByteLen = rawMsg.length; // each char is a single byte here

    const beforeRaw = pool.messageLength;
    const ret2 = pool.update(rawMsg); // no encoding supplied
    assert.strictEqual(ret2, pool, 'update should still return the pool object');

    assert.strictEqual(
      pool.messageLength,
      beforeRaw + rawByteLen,
      'messageLength should increase by raw byte length when no encoding is given'
    );

    // Clean up: restore the original counters so other tests are not affected
    pool.messageLength = originalMessageLength;
    pool.fullMessageLength = originalFullMessageLength;

    done();
  });
});