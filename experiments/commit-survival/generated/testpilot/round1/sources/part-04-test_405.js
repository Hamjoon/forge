let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[20].start', function(done) {
    // Grab the 21st random pool (index 20) and start it
    const pool = node_forge.random.pools[20];
    const md = pool.start();

    // The returned object should have a messageLength of 0
    assert.strictEqual(md.messageLength, 0, 'messageLength should be 0');

    // fullMessageLength should be an array of zeros
    assert.ok(Array.isArray(md.fullMessageLength), 'fullMessageLength should be an array');
    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `fullMessageLength[${i}] should be 0`);
    });

    // messageLength64 should reference the same array as fullMessageLength
    assert.strictEqual(md.messageLength64, md.fullMessageLength,
      'messageLength64 should reference fullMessageLength');

    done();
  });
});