let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[0].start', function(done) {
    // Grab the first entropy pool and start it
    const pool = node_forge.random.pools[0];
    const md = pool.start();

    // The digest should have a zeroed message length
    assert.strictEqual(md.messageLength, 0, 'md.messageLength should be 0');

    // The digest should expose a messageLengthSize that is a multiple of 4
    assert.ok(
      typeof md.messageLengthSize === 'number' && md.messageLengthSize % 4 === 0,
      'md.messageLengthSize should be a number divisible by 4'
    );

    // fullMessageLength (and its alias messageLength64) should be an array of zeros
    const expectedArrayLength = md.messageLengthSize / 4;
    assert.ok(Array.isArray(md.fullMessageLength), 'md.fullMessageLength should be an array');
    assert.strictEqual(md.fullMessageLength.length, expectedArrayLength,
      `md.fullMessageLength should have length ${expectedArrayLength}`);

    md.fullMessageLength.forEach((v, i) => {
      assert.strictEqual(v, 0, `md.fullMessageLength[${i}] should be 0`);
    });

    // The alias messageLength64 must reference the same array instance
    assert.strictEqual(md.fullMessageLength, md.messageLength64,
      'md.fullMessageLength and md.messageLength64 should be the same reference');

    done();
  });
});