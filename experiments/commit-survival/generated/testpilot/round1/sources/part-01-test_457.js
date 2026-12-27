let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[31].start', function(done) {
    // Grab the 32nd entropy pool (index 31) and start it
    const pool = node_forge.random.pools[31];
    const md = pool.start();

    // 1. The message length should be reset to zero
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // 2. fullMessageLength must be an array of the correct size filled with zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    const expectedArrayLength = md.messageLengthSize / 4;
    assert.strictEqual(
      md.fullMessageLength.length,
      expectedArrayLength,
      `fullMessageLength should have length ${expectedArrayLength}`
    );
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // 3. Verify that the internal SHA‑256 state is correctly initialised.
    //    Since the state is private in node‑forge, we check the digest of an
    //    empty message, which must equal the well‑known SHA‑256 of the empty
    //    string.
    const emptyDigestHex = md.digest().toHex();
    const expectedEmptyDigest =
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    assert.strictEqual(
      emptyDigestHex,
      expectedEmptyDigest,
      'SHA‑256 of empty input should match the known constant'
    );

    done();
  });
});