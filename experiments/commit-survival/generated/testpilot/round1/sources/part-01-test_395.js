let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[19].start', function(done) {
    // invoke the start method
    const md = node_forge.random.pools[19].start();

    // 1. message length should be reset to 0
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // 2. fullMessageLength should be an array of zeros with the correct length
    const expectedArrayLength = md.messageLengthSize / 4;
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    assert.strictEqual(md.fullMessageLength.length, expectedArrayLength,
      `fullMessageLength length should be ${expectedArrayLength}`);
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // 3. Instead of checking the private _state (which may not be exposed in newer
    //    versions of node‑forge), verify that the digest of an empty input matches
    //    the SHA‑256 initial hash (i.e. the hash of the empty string).
    const expectedEmptyHash =
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    const actualEmptyHash = md.digest().toHex();
    assert.strictEqual(
      actualEmptyHash,
      expectedEmptyHash,
      'digest of empty input should match SHA‑256 empty string'
    );

    // 4. _input should be a forge buffer (has getBytes method)
    assert.ok(md._input && typeof md._input.getBytes === 'function',
      '_input should be a forge buffer with a getBytes method');

    done();
  });
});