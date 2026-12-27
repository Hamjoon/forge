const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.tls.hmac_sha1', function () {
    // deterministic key
    const key = 'my-secret-key';

    // 8‑byte sequence number (all zeros)
    const seqNum = forge.util.createBuffer(new Uint8Array(8));

    // Record fragment (the payload)
    const fragment = forge.util.createBuffer('TLS test record');

    // TLS record object – this is the shape expected by forge.tls.hmac_sha1
    const record = {
      type: 23,                         // e.g. application_data
      version: { major: 3, minor: 3 }, // TLS 1.2
      length: fragment.length(),       // length of the fragment
      fragment: fragment                 // the actual data
    };

    // -----------------------------------------------------------------
    // Compute the expected HMAC using the generic HMAC API.
    // The TLS helper concatenates:
    //   seqNum (8 bytes) ||
    //   type (1 byte) ||
    //   version.major (1 byte) ||
    //   version.minor (1 byte) ||
    //   length (2 bytes, network order) ||
    //   fragment
    // -----------------------------------------------------------------
    const hmac = forge.hmac.create();
    hmac.start('sha1', key);
    hmac.update(seqNum.bytes());                     // seqNum
    hmac.update(String.fromCharCode(record.type));   // type
    hmac.update(String.fromCharCode(record.version.major));
    hmac.update(String.fromCharCode(record.version.minor));
    hmac.update(String.fromCharCode((record.length >> 8) & 0xff));
    hmac.update(String.fromCharCode(record.length & 0xff));
    hmac.update(fragment.bytes());                    // fragment
    const expected = hmac.digest().bytes();

    // Compute the HMAC using the TLS‑specific helper
    const actual = forge.tls.hmac_sha1(key, seqNum, record);

    // Verify that both results match exactly
    assert.strictEqual(actual, expected);
  });
});