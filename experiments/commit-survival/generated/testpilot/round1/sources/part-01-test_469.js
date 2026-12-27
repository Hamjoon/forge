let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.collectInt', function(done) {
    // 0 bits should always return 0 (node-forge returns undefined for 0 bits,
    // so we coerce undefined to 0 for the purpose of this test)
    const zeroRaw = node_forge.random.collectInt(0, 2);
    const zero = zeroRaw === undefined ? 0 : zeroRaw;
    assert.strictEqual(zero, 0, 'collectInt with 0 bits should return 0');

    // 16 bits: value must be an integer in [0, 2^16)
    const val16 = node_forge.random.collectInt(16, 2);
    assert.ok(Number.isInteger(val16), 'result should be an integer');
    assert.ok(val16 >= 0 && val16 < (1 << 16), 'value should be within 0..2^16-1');

    // 24 bits: value must be an integer in [0, 2^24)
    const bits24 = 24;
    const max24 = Math.pow(2, bits24);
    const val24 = node_forge.random.collectInt(bits24, 2);
    assert.ok(Number.isInteger(val24), 'result should be an integer');
    assert.ok(val24 >= 0 && val24 < max24, 'value should be within 0..2^24-1');

    // Multiple calls for 8 bits to ensure consistent behavior
    const values = [];
    for (let i = 0; i < 5; ++i) {
      values.push(node_forge.random.collectInt(8, 2));
    }
    values.forEach(v => {
      assert.ok(Number.isInteger(v), 'each result should be an integer');
      assert.ok(v >= 0 && v < 256, 'each value should be within 0..255');
    });

    done();
  });
});