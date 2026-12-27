let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[0].update', function(done) {
    // Use the first entropy pool – it is guaranteed to exist.
    const pool = node_forge.random.pools[0];

    // Ensure the internal MD object is created.
    // Calling update with an empty string forces the pool to initialise its MD.
    const initMd = pool.update('', 'utf8');

    // Record the initial message length (should be 0 after the empty update).
    const initialLength = initMd.messageLength || 0;

    // ---------- First update (UTF‑8) ----------
    const msgUtf8 = 'hello';
    const returnedMd1 = pool.update(msgUtf8, 'utf8');

    // The returned MD should be the same object stored in the pool.
    assert.strictEqual(returnedMd1, initMd,
      'update should return the pool\'s md object');

    // The message length should have increased by the UTF‑8 byte length of the string.
    const expectedLengthAfterUtf8 = initialLength + Buffer.from(msgUtf8, 'utf8').length;
    assert.strictEqual(returnedMd1.messageLength, expectedLengthAfterUtf8,
      'md.messageLength should reflect the added UTF‑8 bytes');

    // ---------- Second update (raw bytes) ----------
    const msgRaw = 'world';
    // No encoding argument – Forge treats the string as raw binary.
    const returnedMd2 = pool.update(msgRaw);

    // Again, the same MD object should be returned.
    assert.strictEqual(returnedMd2, initMd,
      'update should still return the same md object');

    // The message length should now include the raw byte length of the second message.
    // For a plain ASCII string, binary and utf8 byte lengths are identical.
    const expectedLengthAfterRaw = expectedLengthAfterUtf8 + Buffer.from(msgRaw, 'binary').length;
    assert.strictEqual(returnedMd2.messageLength, expectedLengthAfterRaw,
      'md.messageLength should reflect the added raw bytes');

    done();
  });
});