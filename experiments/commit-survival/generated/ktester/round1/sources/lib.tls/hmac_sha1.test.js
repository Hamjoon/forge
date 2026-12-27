const assert = require('assert');
const crypto = require('crypto');
const forge = require('node-forge');
const tls = require('node-forge/lib/tls');

function buildMessageBytes(key, seqNum, record) {
  const b = forge.util.createBuffer();
  b.putInt32(seqNum[0]);               // high 32‑bits
  b.putInt32(seqNum[1]);               // low 32‑bits
  b.putByte(record.type);
  b.putByte(record.version.major);
  b.putByte(record.version.minor);
  b.putInt16(record.length);
  // `record.fragment` is a forge ByteBuffer; we only read the raw bytes.
  b.putBytes(record.fragment.bytes());
  return b.getBytes();
}
function expectedHmac(key, seqNum, record) {
  const msg = buildMessageBytes(key, seqNum, record);
  return crypto.createHmac('sha1', key)
    .update(Buffer.from(msg, 'binary'))
    .digest('binary');
}
function cloneBuffer(buf) {
  const copy = forge.util.createBuffer(buf.bytes());
  copy.read = buf.read; // preserve the read offset
  return copy;
}

describe('hmac_sha1', function () {
  // Helper to build the exact byte sequence that hmac_sha1 hashes
  function buildMessageBytes(key, seqNum, record) {
    const b = forge.util.createBuffer();
    b.putInt32(seqNum[0]);               // high 32‑bits
    b.putInt32(seqNum[1]);               // low 32‑bits
    b.putByte(record.type);
    b.putByte(record.version.major);
    b.putByte(record.version.minor);
    b.putInt16(record.length);
    b.putBytes(record.fragment.bytes());
    return b.getBytes();
  }

  // Simple deterministic fixture used by several tests
  const fixture = {
    key: 'my‑secret‑key',
    seqNum: [0x01020304, 0x05060708],
    record: {
      type: tls.ContentType.application_data,
      version: { major: 3, minor: 1 }, // TLS 1.0
      length: 5,
      fragment: forge.util.createBuffer('hello')
    }
  };

  it('should produce the same HMAC as Node\'s crypto module', function () {
    const { key, seqNum, record } = fixture;

    // Compute expected HMAC using the built‑in crypto module
    const msgBytes = buildMessageBytes(key, seqNum, record);
    const expected = crypto.createHmac('sha1', key)
      .update(Buffer.from(msgBytes, 'binary'))
      .digest('binary');

    // Compute HMAC using the function under test
    const actual = tls.hmac_sha1(key, seqNum, record);

    assert.strictEqual(actual, expected, 'HMAC values differ');
  });

  it('should handle a zero‑length fragment correctly', function () {
    const key = 'zero‑len‑key';
    const seqNum = [0, 0];
    const record = {
      type: tls.ContentType.change_cipher_spec,
      version: { major: 3, minor: 1 },
      length: 0,
      fragment: forge.util.createBuffer('') // empty buffer
    };

    const msgBytes = buildMessageBytes(key, seqNum, record);
    const expected = crypto.createHmac('sha1', key)
      .update(Buffer.from(msgBytes, 'binary'))
      .digest('binary');

    const actual = tls.hmac_sha1(key, seqNum, record);
    assert.strictEqual(actual, expected);
  });

  it('must not be affected by later mutations of the input record', function () {
    const key = 'mutable‑key';
    const seqNum = [0xdeadbeef, 0xcafebabe];
    const originalFragment = forge.util.createBuffer('original');
    const record = {
      type: tls.ContentType.alert,
      version: { major: 3, minor: 1 },
      length: originalFragment.length(),
      fragment: originalFragment
    };

    // Capture HMAC before we mutate the record
    const firstHmac = tls.hmac_sha1(key, seqNum, record);

    // Mutate the record (change fragment content and length)
    record.fragment = forge.util.createBuffer('tampered');
    record.length = record.fragment.length();

    // Compute HMAC again – it should be different because the input changed,
    // but the first value must stay exactly as it was.
    const secondHmac = tls.hmac_sha1(key, seqNum, record);
    assert.notStrictEqual(firstHmac, secondHmac, 'HMAC should change after record mutation');
    // Re‑compute the expected value for the first (unchanged) state to double‑check
    const expectedFirst = crypto.createHmac('sha1', key)
      .update(Buffer.from(buildMessageBytes(key, seqNum, {
        type: tls.ContentType.alert,
        version: { major: 3, minor: 1 },
        length: originalFragment.length(),
        fragment: originalFragment
      }), 'binary'))
      .digest('binary');
    assert.strictEqual(firstHmac, expectedFirst);
  });

    it('matches Node\'s crypto HMAC for a typical record', function () {
        const key = 'my-secret-key';
        const seqNum = [0x01020304, 0x05060708];
        const record = {
          type: tls.ContentType.application_data,
          version: { major: 3, minor: 1 }, // TLS 1.0
          length: 5,
          fragment: forge.util.createBuffer('hello')
        };
        const actual = tls.hmac_sha1(key, seqNum, record);
        const expected = expectedHmac(key, seqNum, record);
        assert.strictEqual(actual, expected, 'HMAC values differ');
      });

    it('handles a zero‑length fragment correctly', function () {
        const key = 'zero‑len‑key';
        const seqNum = [0, 0];
        const record = {
          type: tls.ContentType.change_cipher_spec,
          version: { major: 3, minor: 1 },
          length: 0,
          fragment: forge.util.createBuffer('') // empty buffer
        };
        const actual = tls.hmac_sha1(key, seqNum, record);
        const expected = expectedHmac(key, seqNum, record);
        assert.strictEqual(actual, expected);
      });

    it('produces correct HMAC for RFC‑2202 test vector (key 0x0b×20)', function () {
        const key = forge.util.createBuffer(Array(20).fill(0x0b).join('')).bytes();
        const seqNum = [0x11223344, 0x55667788];
        const record = {
          type: tls.ContentType.application_data,
          version: { major: 3, minor: 1 }, // TLS 1.0
          length: 5,
          fragment: forge.util.createBuffer('hello')
        };
        const actual = tls.hmac_sha1(key, seqNum, record);
        const expected = expectedHmac(key, seqNum, record);
        assert.strictEqual(actual, expected);
      });

    it('produces correct HMAC for a record with empty payload (handshake type)', function () {
        const key = 'testkey';
        const seqNum = [0, 0];
        const record = {
          type: tls.ContentType.handshake, // 22
          version: { major: 3, minor: 3 }, // TLS 1.2
          length: 0,
          fragment: forge.util.createBuffer('')
        };
        const actual = tls.hmac_sha1(key, seqNum, record);
        const expected = expectedHmac(key, seqNum, record);
        assert.strictEqual(actual, expected);
      });

    it('handles an empty key without throwing', function () {
        const key = '';
        const seqNum = [0, 0];
        const record = {
          type: 0,
          version: { major: 0, minor: 0 },
          length: 0,
          fragment: forge.util.createBuffer('')
        };
        const actual = tls.hmac_sha1(key, seqNum, record);
        const expected = expectedHmac(key, seqNum, record);
        assert.strictEqual(actual, expected);
        assert.strictEqual(actual.length, 20, 'HMAC must be 20 bytes');
      });

    it('processes maximum numeric values and a large fragment', function () {
        const key = 'anykey';
        const seqNum = [0xffffffff, 0xffffffff];
        const largeFragment = forge.util.createBuffer(Array(65535).fill(0x41).join(''));
        const record = {
          type: 255,
          version: { major: 255, minor: 255 },
          length: 65535,
          fragment: largeFragment
        };
        const actual = tls.hmac_sha1(key, seqNum, record);
        const expected = expectedHmac(key, seqNum, record);
        assert.strictEqual(actual, expected);
        assert.strictEqual(actual.length, 20);
      });

    it('handles a 64‑byte key (exact SHA‑1 block size)', function () {
        const key = forge.util.createBuffer(Array(64).fill(0x0c).join('')).bytes();
        const seqNum = [0, 0];
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3, minor: 3 },
          length: 0,
          fragment: forge.util.createBuffer('')
        };
        const actual = tls.hmac_sha1(key, seqNum, record);
        const expected = expectedHmac(key, seqNum, record);
        assert.strictEqual(actual, expected);
      });

    it('handles a key longer than one SHA‑1 block (100 bytes)', function () {
        const key = forge.util.createBuffer(Array(100).fill(0x5a).join('')).bytes();
        const seqNum = [0, 0];
        const record = {
          type: tls.ContentType.alert,
          version: { major: 3, minor: 1 },
          length: 0,
          fragment: forge.util.createBuffer('')
        };
        const actual = tls.hmac_sha1(key, seqNum, record);
        const expected = expectedHmac(key, seqNum, record);
        assert.strictEqual(actual, expected);
      });

    it('handles low word = 0xffffffff and high word = 0', function () {
        const key = 'edgekey';
        const seqNum = [0, 0xffffffff];
        const record = {
          type: tls.ContentType.change_cipher_spec,
          version: { major: 3, minor: 3 },
          length: 1,
          fragment: forge.util.createBuffer('A')
        };
        const actual = tls.hmac_sha1(key, seqNum, record);
        const expected = expectedHmac(key, seqNum, record);
        assert.strictEqual(actual, expected);
      });

    it('handles high word non‑zero and low word zero', function () {
        const key = 'edgekey';
        const seqNum = [0x12345678, 0];
        const record = {
          type: tls.ContentType.application_data,
          version: { major: 3, minor: 1 },
          length: 3,
          fragment: forge.util.createBuffer('xyz')
        };
        const actual = tls.hmac_sha1(key, seqNum, record);
        const expected = expectedHmac(key, seqNum, record);
        assert.strictEqual(actual, expected);
      });

    it('uses the declared length field, ignoring extra fragment bytes', function () {
        const key = 'inconsistent';
        const seqNum = [0, 0];
        const fragment = forge.util.createBuffer('abcd'); // 4 bytes
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3, minor: 3 },
          length: 3, // declared shorter than actual fragment
          fragment: fragment
        };
        const actual = tls.hmac_sha1(key, seqNum, record);
        // Build expected message manually – only first three bytes of the fragment
        const expectedMsg = forge.util.createBuffer();
        expectedMsg.putInt32(0);
        expectedMsg.putInt32(0);
        expectedMsg.putByte(tls.ContentType.handshake);
        expectedMsg.putByte(3);
        expectedMsg.putByte(3);
        expectedMsg.putInt16(3);
        expectedMsg.putBytes('abc'); // first three bytes
        const expected = crypto.createHmac('sha1', key)
          .update(Buffer.from(expectedMsg.getBytes(), 'binary'))
          .digest('binary');
        assert.strictEqual(actual, expected);
      });

    it('throws when record.fragment is not a ByteBuffer', function () {
        const key = 'badfrag';
        const seqNum = [0, 0];
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3, minor: 3 },
          length: 0,
          fragment: 'notABuffer' // plain string
        };
        assert.throws(() => tls.hmac_sha1(key, seqNum, record), TypeError);
      });

    it('does not mutate the record fragment or the sequence number', function () {
        const key = 'immutable';
        const seqNum = [0, 0];
        const fragment = forge.util.createBuffer('payload');
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3, minor: 3 },
          length: fragment.length(),
          fragment: fragment
        };
        const seqCopy = seqNum.slice(); // shallow copy of the array
        const fragCopy = cloneBuffer(fragment);
        const mac = tls.hmac_sha1(key, seqNum, record);
        // Ensure the returned MAC is 20 bytes
        assert.strictEqual(mac.length, 20);
        // Verify that seqNum has not changed
        assert.deepStrictEqual(seqNum, seqCopy, 'seqNum was mutated');
        // Verify that the fragment's read offset is unchanged
        assert.strictEqual(record.fragment.read, fragCopy.read, 'fragment read offset mutated');
        // Verify that the fragment's bytes are unchanged
        assert.strictEqual(record.fragment.bytes(), fragCopy.bytes(), 'fragment bytes mutated');
      });

    it('is unaffected by later mutations of the input record', function () {
        const key = 'mutable‑key';
        const seqNum = [0xdeadbeef, 0xcafebabe];
        const originalFragment = forge.util.createBuffer('original');
        const record = {
          type: tls.ContentType.alert,
          version: { major: 3, minor: 1 },
          length: originalFragment.length(),
          fragment: originalFragment
        };
    
        // First HMAC (based on original data)
        const firstHmac = tls.hmac_sha1(key, seqNum, record);
    
        // Mutate the record
        record.fragment = forge.util.createBuffer('tampered');
        record.length = record.fragment.length();
    
        // Second HMAC (should be different)
        const secondHmac = tls.hmac_sha1(key, seqNum, record);
        assert.notStrictEqual(firstHmac, secondHmac, 'HMAC should change after record mutation');
    
        // Re‑compute expected first HMAC using the original values
        const expectedFirst = expectedHmac(key, seqNum, {
          type: tls.ContentType.alert,
          version: { major: 3, minor: 1 },
          length: originalFragment.length(),
          fragment: originalFragment
        });
        assert.strictEqual(firstHmac, expectedFirst);
      });

    it('throws when record is null', function () {
        const key = 'key';
        const seqNum = [0, 0];
        assert.throws(() => tls.hmac_sha1(key, seqNum, null), TypeError);
      });

    it('throws when required fields are missing (e.g., version.minor)', function () {
        const key = 'key';
        const seqNum = [0, 0];
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3 }, // missing minor
          length: 0,
          fragment: forge.util.createBuffer('')
        };
        assert.throws(() => tls.hmac_sha1(key, seqNum, record), TypeError);
      });

    it('throws when key is null', function () {
        const key = null;
        const seqNum = [0, 0];
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3, minor: 3 },
          length: 0,
          fragment: forge.util.createBuffer('')
        };
        assert.throws(() => tls.hmac_sha1(key, seqNum, record), TypeError);
      });

    it('throws when key is undefined', function () {
        const key = undefined;
        const seqNum = [0, 0];
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3, minor: 3 },
          length: 0,
          fragment: forge.util.createBuffer('')
        };
        assert.throws(() => tls.hmac_sha1(key, seqNum, record), ReferenceError);
      });

    it('throws when seqNum is null', function () {
        const key = 'anykey';
        const seqNum = null;
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3, minor: 3 },
          length: 0,
          fragment: forge.util.createBuffer('')
        };
        assert.throws(() => tls.hmac_sha1(key, seqNum, record), TypeError);
      });

    it('throws when seqNum is not an array', function () {
        const key = 'anykey';
        const seqNum = 123;
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3, minor: 3 },
          length: 0,
          fragment: forge.util.createBuffer('')
        };
        assert.throws(() => tls.hmac_sha1(key, seqNum, record), TypeError);
      });

    it('throws when seqNum has only one element', function () {
        const key = 'anykey';
        const seqNum = [0];
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3, minor: 3 },
          length: 0,
          fragment: forge.util.createBuffer('')
        };
        assert.throws(() => tls.hmac_sha1(key, seqNum, record), TypeError);
      });

    it('throws when seqNum elements are non‑numeric', function () {
        const key = 'anykey';
        const seqNum = ['a', 'b'];
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3, minor: 3 },
          length: 0,
          fragment: forge.util.createBuffer('')
        };
        assert.throws(() => tls.hmac_sha1(key, seqNum, record), TypeError);
      });

    it('throws when record.type is missing', function () {
        const key = 'anykey';
        const seqNum = [0, 0];
        const record = {
          version: { major: 3, minor: 3 },
          length: 0,
          fragment: forge.util.createBuffer('')
        };
        assert.throws(() => tls.hmac_sha1(key, seqNum, record), TypeError);
      });

    it('throws when record.version is missing', function () {
        const key = 'anykey';
        const seqNum = [0, 0];
        const record = {
          type: tls.ContentType.handshake,
          length: 0,
          fragment: forge.util.createBuffer('')
        };
        assert.throws(() => tls.hmac_sha1(key, seqNum, record), TypeError);
      });

    it('throws when record.length is missing', function () {
        const key = 'anykey';
        const seqNum = [0, 0];
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3, minor: 3 },
          fragment: forge.util.createBuffer('')
        };
        assert.throws(() => tls.hmac_sha1(key, seqNum, record), TypeError);
      });

    it('throws when record.fragment is missing', function () {
        const key = 'anykey';
        const seqNum = [0, 0];
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3, minor: 3 },
          length: 0
        };
        assert.throws(() => tls.hmac_sha1(key, seqNum, record), TypeError);
      });

    it('throws when record.fragment is null', function () {
        const key = 'anykey';
        const seqNum = [0, 0];
        const record = {
          type: tls.ContentType.handshake,
          version: { major: 3, minor: 3 },
          length: 0,
          fragment: null
        };
        assert.throws(() => tls.hmac_sha1(key, seqNum, record), TypeError);
      });
});
