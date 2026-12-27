let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.cipher.modes.cbc.prototype.start', function (done) {
    // Helper to get a fresh CBC mode context
    function newCbcContext() {
      return { blockSize: 16 };
    }

    const cbcMode = node_forge.cipher.modes.cbc;

    // 1. Valid IV – should set _iv and _prev correctly
    let ctx1 = newCbcContext();
    const iv = '1234567890abcdef'; // 16‑byte string
    cbcMode.start.call(ctx1, { iv: iv });
    // _iv should be a string of length blockSize
    assert.strictEqual(typeof ctx1._iv, 'string');
    assert.strictEqual(ctx1._iv.length, ctx1.blockSize);
    // _prev should be a copy of the transformed IV
    assert.deepStrictEqual(ctx1._iv, ctx1._prev);

    // 2. IV is null but a previous block exists – should reuse previous block
    let ctx2 = newCbcContext();
    ctx2._prev = 'fedcba0987654321'; // some previous block
    cbcMode.start.call(ctx2, { iv: null });
    assert.strictEqual(ctx2._iv, ctx2._prev);
    // Ensure that a new reference was created (strings are immutable, so value equality is enough)

    // 3. IV is null with no previous block – should throw
    let ctx3 = newCbcContext();
    assert.throws(() => {
      cbcMode.start.call(ctx3, { iv: null });
    }, /Invalid IV parameter/);

    // 4. IV option missing entirely – should throw
    let ctx4 = newCbcContext();
    assert.throws(() => {
      cbcMode.start.call(ctx4, {});
    }, /Invalid IV parameter/);

    done();
  });
});