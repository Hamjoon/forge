let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.util.binary.base58.decode', function (done) {
    const base58 = node_forge.util.binary.base58;

    // Simple known mappings: "1" -> 0x00, "2" -> 0x01
    // node‑forge returns a Uint8Array/Buffer, so compare with Buffer objects.
    assert.deepStrictEqual(
      base58.decode('1'),
      Buffer.from([0x00])
    );
    assert.deepStrictEqual(
      base58.decode('2'),
      Buffer.from([0x01])
    );

    // Round‑trip test: encode a binary string then decode it back.
    const originalStr = '\x00\x01\x02\xff';
    const originalBuf = Buffer.from(originalStr, 'binary');
    const encoded = base58.encode(originalStr);
    const roundtrip = base58.decode(encoded);
    assert.deepStrictEqual(roundtrip, originalBuf);

    // Test the maxline argument – it should ignore line breaks up to the given length.
    // Insert line breaks every 4 characters.
    const encodedWithNewlines = encoded.match(/.{1,4}/g).join('\n');
    const decodedWithMaxline = base58.decode(encodedWithNewlines, 4);
    assert.deepStrictEqual(decodedWithMaxline, originalBuf);

    done();
  });
});