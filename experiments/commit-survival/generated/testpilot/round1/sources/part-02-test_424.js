let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[0].update', function (done) {
    // Ensure the PRNG pools are initialized – calling getBytes will lazily
    // create the pool objects if they are not already present.
    forge.random.getBytes(1);

    // Use the first pool that is guaranteed to exist.
    const pool = forge.random.pools[0];
    if (!pool || !pool.md) {
      return done(new Error('Unable to locate a valid random pool with an md object.'));
    }

    // Preserve the original state so the test can be run repeatedly.
    const originalMessageLength = pool.md.messageLength;
    const originalFullMessageLength = pool.md.fullMessageLength.slice();

    // ---- Test with explicit UTF-8 encoding ----
    const msg = 'hello';
    const encodedMsg = forge.util.encodeUtf8(msg);
    const expectedIncUtf8 = encodedMsg.length;

    const mdAfterUtf8 = pool.update(msg, 'utf8');

    // The method should return the internal md object.
    assert.strictEqual(mdAfterUtf8, pool.md, 'update should return the md object');

    // Message length should increase by the number of UTF‑8 bytes.
    assert.strictEqual(
      pool.md.messageLength,
      originalMessageLength + expectedIncUtf8,
      'messageLength should be increased by UTF‑8 byte count'
    );

    // fullMessageLength is an array of 32‑bit words; the least‑significant word
    // (last element) should reflect the same increment modulo 2^32.
    const lastIdx = pool.md.fullMessageLength.length - 1;
    const expectedFullIncUtf8 = (originalFullMessageLength[lastIdx] + expectedIncUtf8) >>> 0;
    assert.strictEqual(
      pool.md.fullMessageLength[lastIdx],
      expectedFullIncUtf8,
      'fullMessageLength least‑significant word should be updated correctly'
    );

    // ---- Test without specifying an encoding (raw string) ----
    const beforeMsgLen = pool.md.messageLength;
    const beforeFull = pool.md.fullMessageLength.slice();

    const mdAfterRaw = pool.update(msg); // no encoding argument

    assert.strictEqual(mdAfterRaw, pool.md, 'update should still return the md object');

    // When no encoding is given the raw string length is used.
    const expectedIncRaw = msg.length;
    assert.strictEqual(
      pool.md.messageLength,
      beforeMsgLen + expectedIncRaw,
      'messageLength should be increased by raw string length'
    );

    const lastIdxRaw = pool.md.fullMessageLength.length - 1;
    const expectedFullIncRaw = (beforeFull[lastIdxRaw] + expectedIncRaw) >>> 0;
    assert.strictEqual(
      pool.md.fullMessageLength[lastIdxRaw],
      expectedFullIncRaw,
      'fullMessageLength least‑significant word should be updated correctly for raw input'
    );

    done();
  });
});