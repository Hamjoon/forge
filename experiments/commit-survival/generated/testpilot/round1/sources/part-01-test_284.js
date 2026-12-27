let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.hmac.create', function(done) {
    // Known test vector (RFC 2202) for HMAC-SHA1:
    // key = "key"
    // data = "The quick brown fox jumps over the lazy dog"
    // HMAC-SHA1 = de7c9b85b8b78aa6bc8a7a36f70a90701c9db4d9
    const expectedHex = 'de7c9b85b8b78aa6bc8a7a36f70a90701c9db4d9';

    // Create HMAC context
    const hmac = node_forge.hmac.create();

    // Initialise with SHA1 and the key
    hmac.start('sha1', 'key');

    // Feed the message
    hmac.update('The quick brown fox jumps over the lazy dog');

    // Obtain the MAC and convert to hex string
    const mac = hmac.getMac(); // returns a byte buffer
    const macHex = mac.toHex();

    // Verify the result matches the known vector
    assert.strictEqual(macHex, expectedHex, 'HMAC-SHA1 output does not match expected value');

    done();
  });
});