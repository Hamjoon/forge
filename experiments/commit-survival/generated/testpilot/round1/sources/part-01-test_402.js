let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[20].update', function(done) {
    // Grab the 21st entropy pool (index 20)
    const pool = node_forge.random.pools[20];

    // Basic sanity checks
    assert(pool, 'Pool should exist');
    assert(typeof pool.update === 'function', 'Pool should have an update method');
    assert(pool.md, 'Pool should have an md object');

    // Record the initial message length (may be 0 or some previous value)
    const initialLen = pool.md.messageLength || 0;

    // 1️⃣ Test UTF‑8 encoding handling
    const utf8Msg = 'hello 🌍'; // contains multibyte characters
    const returnedMd = pool.update(utf8Msg, 'utf8');

    // The update method should return the same md object
    assert.strictEqual(returnedMd, pool.md, 'update should return the md object');

    // Compute expected byte length after UTF‑8 encoding
    const expectedUtf8Len = Buffer.from(utf8Msg, 'utf8').length;
    assert.strictEqual(
      pool.md.messageLength,
      initialLen + expectedUtf8Len,
      'messageLength should increase by UTF‑8 byte length'
    );

    // 2️⃣ Test raw binary string handling (no encoding argument)
    const binaryMsg = '\x01\x02\x03\x04\x05';
    const beforeBinaryLen = pool.md.messageLength;
    pool.update(binaryMsg); // no encoding => raw bytes

    assert.strictEqual(
      pool.md.messageLength,
      beforeBinaryLen + binaryMsg.length,
      'messageLength should increase by raw string length when no encoding is given'
    );

    // 3️⃣ Ensure the returned md object is still the same after the second call
    assert.strictEqual(pool.update('test'), pool.md, 'subsequent calls still return the same md object');

    done();
  });
});