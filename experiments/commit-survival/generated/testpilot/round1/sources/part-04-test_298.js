let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.plugin.formatKey', function(done) {
    // a deterministic 16‑byte key (0x00 … 0x0f)
    const key = '\x00\x01\x02\x03\x04\x05\x06\x07\x08\x09\x0a\x0b\x0c\x0d\x0e\x0f';

    // result from the function under test
    const result = node_forge.random.plugin.formatKey(key);

    // manual expansion – exactly what formatKey does internally
    const tmp = node_forge.util.createBuffer(key);
    const keyArray = [
      tmp.getInt32(),
      tmp.getInt32(),
      tmp.getInt32(),
      tmp.getInt32()
    ];
    const expected = node_forge.aes._expandKey(keyArray, false);

    // compare the two arrays of 32‑bit words
    assert.deepStrictEqual(result, expected);
    done();
  });
});