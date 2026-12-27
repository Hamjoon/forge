let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.asn1.getBerValueLength', function (done) {
    // Short form length (length < 128)
    // Tag: INTEGER (0x02), Length: 0x01, Value: 0x05
    let shortBuf = node_forge.util.createBuffer('\x02\x01\x05', 'raw');
    // Advance past the tag byte so that getBerValueLength sees the length octet
    shortBuf.getByte(); // consumes 0x02 (the tag)
    let shortLen = node_forge.asn1.getBerValueLength(shortBuf);
    assert.strictEqual(shortLen, 1, 'Short form length should be 1');

    // Long form length (length >= 128)
    // Tag: OCTET STRING (0x04), Length: 0x81 0x80 (128), Value: 128 zero bytes
    let longValue = '\x00'.repeat(128);
    let longBuf = node_forge.util.createBuffer('\x04\x81\x80' + longValue, 'raw');
    // Skip the tag byte (0x04) before reading the length
    longBuf.getByte(); // consumes 0x04 (the tag)
    let longLen = node_forge.asn1.getBerValueLength(longBuf);
    assert.strictEqual(longLen, 128, 'Long form length should be 128');

    done();
  });
});