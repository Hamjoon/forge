let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[20].update', function (done) {
    // Grab the 21st entropy pool (index 20)
    const pool = node_forge.random.pools[20];

    // Basic sanity checks
    assert(pool, 'Pool should exist');
    assert(typeof pool.update === 'function', 'Pool should have an update method');

    // -----------------------------------------------------------------
    // 1️⃣ Test UTF‑8 encoding handling
    // -----------------------------------------------------------------
    const utf8Msg = 'hello 🌍'; // contains multibyte characters

    // Call update – it returns the underlying message‑digest (md) object
    const mdAfterUtf8 = pool.update(utf8Msg, 'utf8');

    // The update method should return the same md object each time
    assert.strictEqual(mdAfterUtf8, pool.update(utf8Msg, 'utf8'), 'update should consistently return the md object');

    // Compute expected byte length after UTF‑8 encoding
    const expectedUtf8Len = Buffer.from(utf8Msg, 'utf8').length;

    // The md object tracks the total number of bytes it has processed
    assert.strictEqual(
      mdAfterUtf8.messageLength,
      expectedUtf8Len,
      'messageLength should equal the UTF‑8 byte length after first update'
    );

    // -----------------------------------------------------------------
    // 2️⃣ Test raw binary string handling (no encoding argument)
    // -----------------------------------------------------------------
    const binaryMsg = '\x01\x02\x03\x04\x05';

    // Record length before the binary update
    const beforeBinaryLen = mdAfterUtf8.messageLength;

    // Update with a raw binary string (no encoding argument)
    const mdAfterBinary = pool.update(binaryMsg);

    // Verify that the same md object is still returned
    assert.strictEqual(mdAfterBinary, mdAfterUtf8, 'subsequent calls should keep returning the same md object');

    // Length should increase by the raw string length
    assert.strictEqual(
      mdAfterBinary.messageLength,
      beforeBinaryLen + binaryMsg.length,
      'messageLength should increase by raw string length when no encoding is given'
    );

    // -----------------------------------------------------------------
    // 3️⃣ Ensure the returned md object is still the same after another call
    // -----------------------------------------------------------------
    const mdAfterThird = pool.update('test');
    assert.strictEqual(mdAfterThird, mdAfterUtf8, 'subsequent calls still return the same md object');

    done();
  });
});