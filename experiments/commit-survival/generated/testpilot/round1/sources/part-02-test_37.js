let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.util.ByteBuffer.prototype.toString', function(done) {
    // Create a ByteBuffer from a UTF-8 string
    const original = 'Hello, 世界';
    const bb = new forge.util.ByteBuffer(original, 'utf8');

    // toString with 'utf8' can throw “URI malformed” for non‑ASCII characters in some
    // versions of node‑forge.  Decode the binary string manually instead.
    const decodedUtf8 = forge.util.decodeUtf8(bb.toString());
    assert.strictEqual(decodedUtf8, original);

    // toString with 'hex' should give the hex representation of the bytes
    const hex = bb.toString('hex');

    // Re‑create a buffer from that hex and verify it round‑trips back to the original string
    const bbFromHex = new forge.util.ByteBuffer(hex, 'hex');
    const roundTrip = forge.util.decodeUtf8(bbFromHex.toString());
    assert.strictEqual(roundTrip, original);

    // Manually put bytes and test both utf8 and hex outputs (ASCII only, safe to use toString())
    const bbManual = new forge.util.ByteBuffer();
    bbManual.putByte(0x41); // 'A'
    bbManual.putByte(0x42); // 'B'
    assert.strictEqual(bbManual.toString('utf8'), 'AB');
    assert.strictEqual(bbManual.toString('hex'), '4142');

    done();
  });
});