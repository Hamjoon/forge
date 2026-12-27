let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node_forge.util.xorBytes', function(done) {
    // Simple 4‑byte test
    const s1 = String.fromCharCode(0x00, 0xFF, 0x55, 0xAA);
    const s2 = String.fromCharCode(0xFF, 0x00, 0xAA, 0x55);
    const n = 4;
    const expected = String.fromCharCode(0xFF, 0xFF, 0xFF, 0xFF);
    const result = node_forge.util.xorBytes(s1, s2, n);
    assert.strictEqual(result, expected, 'xor of 4 bytes should be all 0xFF');

    // Partial length (n < string length)
    const n2 = 2;
    const expected2 = String.fromCharCode(0xFF, 0xFF);
    const result2 = node_forge.util.xorBytes(s1, s2, n2);
    assert.strictEqual(result2, expected2, 'xor of first 2 bytes should be 0xFF,0xFF');

    // Longer strings (>10 bytes) to exercise the internal grouping logic
    const len = 15;
    let a = '';
    let b = '';
    for (let i = 0; i < len; ++i) {
      a += String.fromCharCode(i);
      b += String.fromCharCode(0xFF - i);
    }
    const result3 = node_forge.util.xorBytes(a, b, len);
    // Build expected result manually
    let expected3 = '';
    for (let i = 0; i < len; ++i) {
      expected3 += String.fromCharCode(i ^ (0xFF - i));
    }
    assert.strictEqual(result3, expected3, 'xor of 15 bytes should match manual calculation');

    done();
  });
});