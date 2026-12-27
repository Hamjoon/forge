const assert = require('assert');
const crypto = require('crypto');
const forge = require('node-forge');
const tls = require('node-forge/lib/tls');

describe('hmac_sha1', function () {
  // common values used by the tests
  const key = 'my secret key';
  // use a 64‑bit sequence number that fits safely in a JavaScript number
  const seqNum = 0x0000000100000002; // high=1, low=2
  const record = {
    type: tls.ContentType.handshake, // 22
    version: { major: 3, minor: 1 }, // TLS 1.0
    length: 5,
    fragment: forge.util.createBuffer('hello')
  };

  /**
   * Helper that builds the exact byte string that `hmac_sha1` hashes.
   * Mirrors the implementation in lib/tls.js.
   */
  function buildMacInput(seq, rec) {
    // split the 64‑bit sequence number into two 32‑bit words (big‑endian)
    const high = Math.floor(seq / 0x100000000) >>> 0;
    const low = seq >>> 0;

    const buf = Buffer.alloc(8 + 1 + 1 + 1 + 2 + rec.fragment.length());
    let offset = 0;
    // seq high 32‑bits
    buf.writeUInt32BE(high, offset);
    offset += 4;
    // seq low 32‑bits
    buf.writeUInt32BE(low, offset);
    offset += 4;
    // type
    buf.writeUInt8(rec.type, offset);
    offset += 1;
    // version.major
    buf.writeUInt8(rec.version.major, offset);
    offset += 1;
    // version.minor
    buf.writeUInt8(rec.version.minor, offset);
    offset += 1;
    // length (uint16 big‑endian)
    buf.writeUInt16BE(rec.length, offset);
    offset += 2;
    // fragment bytes
    rec.fragment.copy(buf, offset);
    return buf;
  }

  it('should compute the correct HMAC‑SHA1 MAC', function () {
    // expected value using Node's crypto module
    const macInput = buildMacInput(seqNum, record);
    const expected = crypto.createHmac('sha1', key).update(macInput).digest('binary');

    // value returned by the function under test
    const actual = tls.hmac_sha1(key, seqNum, record);

    assert.strictEqual(actual, expected, 'MAC values must match');
    assert.strictEqual(actual.length, 20, 'MAC length must be 20 bytes (SHA‑1)');
  });

  it('should handle an empty fragment correctly', function () {
    const emptyRecord = {
      type: tls.ContentType.application_data,
      version: { major: 3, minor: 3 }, // TLS 1.2 version (doesn’t matter for MAC)
      length: 0,
      fragment: forge.util.createBuffer('') // empty buffer
    };
    const macInput = buildMacInput(seqNum, emptyRecord);
    const expected = crypto.createHmac('sha1', key).update(macInput).digest('binary');
    const actual = tls.hmac_sha1(key, seqNum, emptyRecord);

    assert.strictEqual(actual, expected, 'MAC for empty fragment must match');
    assert.strictEqual(actual.length, 20, 'MAC length must still be 20 bytes');
  });
});
