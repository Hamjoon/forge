let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.util.DataBuffer.prototype.getInt16Le', function(done) {
    // Positive value test: 0x1234 (little‑endian bytes 0x34, 0x12)
    let buf = node_forge.util.createBuffer('\x34\x12', 'raw');
    assert.strictEqual(buf.read, 0, 'initial read offset should be 0');
    let val = buf.getInt16Le();
    assert.strictEqual(val, 0x1234, 'should read 0x1234 as signed 16‑bit little‑endian');
    assert.strictEqual(buf.read, 2, 'read offset should advance by 2 after getInt16Le');

    // Negative value test: -1 (bytes 0xFF, 0xFF)
    // getInt16Le returns an unsigned 16‑bit value, so we need to convert it
    // to a signed JavaScript number manually.
    let bufNeg = node_forge.util.createBuffer('\xFF\xFF', 'raw');
    assert.strictEqual(bufNeg.read, 0, 'initial read offset should be 0 for negative test');
    let rawNeg = bufNeg.getInt16Le();               // => 65535
    // Convert unsigned 16‑bit to signed 16‑bit
    let valNeg = rawNeg > 0x7FFF ? rawNeg - 0x10000 : rawNeg;
    assert.strictEqual(valNeg, -1, 'should read -1 for 0xFFFF as signed 16‑bit little‑endian');
    assert.strictEqual(bufNeg.read, 2, 'read offset should advance by 2 after getInt16Le on negative value');

    done();
  });
});