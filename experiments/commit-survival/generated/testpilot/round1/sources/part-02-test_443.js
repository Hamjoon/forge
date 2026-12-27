let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[27].update', function(done) {
    // Grab the specific entropy pool
    const pool = node_forge.random.pools[27];

    // Ensure we have a fresh reference to the internal MD object
    const md = pool.md;

    // Record the initial message length (may be 0 or a previous value)
    const initialLength = md.messageLength || 0;

    // First update using UTF‑8 encoding
    const msgUtf8 = 'hello';
    const returnedMd1 = pool.update(msgUtf8, 'utf8');

    // The returned MD should be the same object stored in the pool
    assert.strictEqual(returnedMd1, md, 'update should return the pool\'s md object');

    // The message length should have increased by the UTF‑8 byte length of the string
    // For plain ASCII characters, length in bytes equals string length
    const expectedLengthAfterUtf8 = initialLength + Buffer.from(msgUtf8, 'utf8').length;
    assert.strictEqual(md.messageLength, expectedLengthAfterUtf8,
      'md.messageLength should reflect the added UTF‑8 bytes');

    // Second update without specifying an encoding (should treat msg as raw bytes)
    const msgRaw = 'world';
    const returnedMd2 = pool.update(msgRaw); // encoding undefined

    // Again, the same MD object should be returned
    assert.strictEqual(returnedMd2, md, 'update should still return the same md object');

    // The message length should now include the raw byte length of the second message
    const expectedLengthAfterRaw = expectedLengthAfterUtf8 + Buffer.from(msgRaw, 'binary').length;
    assert.strictEqual(md.messageLength, expectedLengthAfterRaw,
      'md.messageLength should reflect the added raw bytes');

    done();
  });
});