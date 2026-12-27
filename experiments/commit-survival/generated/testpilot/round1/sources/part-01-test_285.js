let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.hmac.create', function(done) {
    // RFC 4231 Test Case 1 (HMAC‑SHA256)
    // key = 20 bytes of 0x0b
    // data = "Hi There"
    // expected HMAC = b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7
    const expectedHex = 'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7';

    // build the key buffer (20 * 0x0b)
    const keyBuf = node_forge.util.createBuffer();
    for (let i = 0; i < 20; ++i) {
      keyBuf.putByte(0x0b);
    }

    // create HMAC context and start it with SHA‑256 and the key
    const hmac = node_forge.hmac.create();
    hmac.start('sha256', keyBuf);

    // update with the message
    hmac.update('Hi There');

    // finalize and get the MAC
    const mac = hmac.getMac(); // returns a ByteStringBuffer
    const macHex = mac.toHex();

    // verify against the known test vector
    assert.strictEqual(macHex, expectedHex, 'HMAC‑SHA256 does not match RFC 4231 test vector');

    done();
  });
});