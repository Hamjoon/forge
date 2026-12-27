let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.tls.hmac_sha1', function(done) {
    // Prepare inputs
    const key = 'testkey';
    const seqNum = [0, 0]; // high and low 32‑bit parts
    const record = {
      type: 0x17, // Application Data
      version: { major: 3, minor: 3 }, // TLS 1.2
      length: 5,
      fragment: node_forge.util.createBuffer('hello')
    };

    // Compute the expected MAC manually (same steps as the implementation)
    const hmacManual = node_forge.hmac.create();
    hmacManual.start('SHA1', key);
    const b = node_forge.util.createBuffer();
    b.putInt32(seqNum[0]);
    b.putInt32(seqNum[1]);
    b.putByte(record.type);
    b.putByte(record.version.major);
    b.putByte(record.version.minor);
    b.putInt16(record.length);
    b.putBytes(record.fragment.bytes());
    hmacManual.update(b.getBytes());
    const expected = hmacManual.digest().getBytes();

    // Use the function under test
    const actual = node_forge.tls.hmac_sha1(key, seqNum, record);

    // Verify that both results match
    assert.strictEqual(actual, expected);
    done();
  });
});