let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.tls.hmac_sha1', function(done) {
    // Prepare deterministic inputs
    const key = 'my-secret-key';
    // 8‑byte sequence number (all zeros for simplicity)
    const seqNum = node_forge.util.createBuffer(new Uint8Array(8));
    // Record data (type + version + length + fragment) – using a simple example
    const record = node_forge.util.createBuffer('TLS test record');

    // Compute the expected HMAC using the generic HMAC API
    const hmac = node_forge.hmac.create();
    hmac.start('sha1', key);
    hmac.update(seqNum.bytes());
    hmac.update(record.bytes());
    const expected = hmac.digest().bytes();

    // Compute the HMAC using the TLS‑specific helper
    const actual = node_forge.tls.hmac_sha1(key, seqNum, record);

    // Verify that both results match exactly
    assert.strictEqual(actual, expected);
    done();
  });
});