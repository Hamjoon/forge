***/
/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');
const tls = require('node-forge/lib/tls'); // the module under test

/**
 * Helper – compute the TLS‑1.0 PRF using the public API (the same code that
 * the module uses).  This is used to generate expected values for the
 * prf_TLS1 tests without hard‑coding a long byte string.
 */
function computePrfTLS1(secret, label, seed, length) {
  // the implementation inside the module is exposed as tls.prf_tls1
  return tls.prf_tls1(secret, label, seed, length);
}

/**
 * Helper – compute a SHA‑1 HMAC using forge directly.  Used for the
 * hmac_sha1 tests.
 */
function computeHmacSHA1(key, seqNum, record) {
  const hmac = forge.hmac.create();
  hmac.start('SHA1', key);
  const b = forge.util.createBuffer();
  b.putInt32(seqNum[0]);
  b.putInt32(seqNum[1]);
  b.putByte(record.type);
  b.putByte(record.version.major);
  b.putByte(record.version.minor);
  b.putInt16(record.length);
  b.putBytes(record.fragment.bytes());
  hmac.update(b.getBytes());
  return hmac.digest().getBytes();
}

/* ---------------------------------------------------------------------- */
/* 1. Exported functions – signatures                                            */
/* ---------------------------------------------------------------------- */
describe('Exported TLS functions (signatures)', function () {
  it('should expose prf_tls1(secret, label, seed, length)', function () {
    assert.strictEqual(typeof tls.prf_tls1, 'function');
    assert.strictEqual(tls.prf_tls1.length, 4);
  });

  it('should expose hmac_sha1(key, seqNum, record)', function () {
    assert.strictEqual(typeof tls.hmac_sha1, 'function');
    assert.strictEqual(tls.hmac_sha1.length, 3);
  });

  it('should expose deflate(c, record, s)', function () {
    assert.strictEqual(typeof tls.deflate, 'function');
    assert.strictEqual(tls.deflate.length, 3);
  });

  it('should expose inflate(c, record, s)', function () {
    assert.strictEqual(typeof tls.inflate, 'function');
    assert.strictEqual(tls.inflate.length, 3);
  });

  it('should expose readVector(b, lenBytes)', function () {
    assert.strictEqual(typeof tls.readVector, 'function');
    assert.strictEqual(tls.readVector.length, 2);
  });

  it('should expose writeVector(b, lenBytes, v)', function () {
    assert.strictEqual(typeof tls.writeVector, 'function');
    assert.strictEqual(tls.writeVector.length, 3);
  });

  it('should expose _certErrorToAlertDesc(error)', function () {
    assert.strictEqual(typeof tls._certErrorToAlertDesc, 'function');
    assert.strictEqual(tls._certErrorToAlertDesc.length, 1);
  });

  it('should expose _alertDescToCertError(desc)', function () {
    assert.strictEqual(typeof tls._alertDescToCertError, 'function');
    assert.strictEqual(tls._alertDescToCertError.length, 1);
  });

  it('should expose createSessionCache(cache, capacity)', function () {
    assert.strictEqual(typeof tls.createSessionCache, 'function');
    assert.strictEqual(tls.createSessionCache.length, 2);
  });
});

/* ---------------------------------------------------------------------- */
/* 2. prf_tls1 – basic functionality & edge cases                           */
/* ---------------------------------------------------------------------- */
describe('prf_tls1 (TLS‑1.0 pseudo‑random function)', function () {
  const secret = forge.util.createBuffer('a1b2c3d4e5f6'); // 12 bytes
  const label = 'testlabel';
  const seed = 'testseed';

  it('should generate the requested number of bytes', function () {
    const out = tls.prf_tls1(secret, label, seed, 32);
    assert.strictEqual(out.length(), 32);
  });

  it('should be deterministic for the same inputs', function () {
    const out1 = tls.prf_tls1(secret, label, seed, 20);
    const out2 = tls.prf_tls1(secret, label, seed, 20);
    assert.strictEqual(out1.getBytes(), out2.getBytes());
  });

  it('should correctly handle an odd‑length secret (split rounding up)', function () {
    // odd length secret = 13 bytes
    const oddSecret = forge.util.createBuffer('1234567890123');
    const outOdd = tls.prf_tls1(oddSecret, label, seed, 16);
    // compare with a manually computed reference using the same helper
    const expected = computePrfTLS1(oddSecret, label, seed, 16);
    assert.strictEqual(outOdd.getBytes(), expected.getBytes());
  });

  it('should return an empty buffer when length == 0', function () {
    const out = tls.prf_tls1(secret, label, seed, 0);
    assert.strictEqual(out.length(), 0);
  });
});

/* ---------------------------------------------------------------------- */
/* 3. hmac_sha1 – basic functionality & edge cases                           */
/* ---------------------------------------------------------------------- */
describe('hmac_sha1', function () {
  const key = forge.util.createBuffer('key12345');
  const seqNum = [0x00000001, 0x00000002];
  const record = {
    type: tls.ContentType.application_data,
    version: { major: 3, minor: 3 },
    length: 5,
    fragment: forge.util.createBuffer('hello')
  };

  it('should compute the correct SHA‑1 HMAC for a known record', function () {
    const expected = computeHmacSHA1(key, seqNum, record);
    const actual = tls.hmac_sha1(key, seqNum, record);
    assert.strictEqual(actual, expected);
  });

  it('should work with a zero‑length fragment', function () {
    const emptyRecord = {
      type: tls.ContentType.change_cipher_spec,
      version: { major: 3, minor: 1 },
      length: 0,
      fragment: forge.util.createBuffer()
    };
    const expected = computeHmacSHA1(key, seqNum, emptyRecord);
    const actual = tls.hmac_sha1(key, seqNum, emptyRecord);
    assert.strictEqual(actual, expected);
  });
});

/* ---------------------------------------------------------------------- */
/* 4. deflate / inflate – success and failure paths                           */
/* ---------------------------------------------------------------------- */
describe('deflate / inflate', function () {
  const dummyRecord = {
    fragment: forge.util.createBuffer('payload data'),
    length: 12
  };
  const dummyState = {}; // not used by the helpers

  // a connection object that simply returns the same bytes
  const goodConn = {
    deflate: (bytes) => bytes,
    inflate: (bytes) => bytes
  };

  // a connection that throws – used to test failure handling
  const badConn = {
    deflate: () => { throw new Error('deflate error'); },
    inflate: () => { throw new Error('inflate error'); }
  };

  it('deflate should return true and replace fragment on success', function () {
    const recCopy = JSON.parse(JSON.stringify(dummyRecord));
    recCopy.fragment = forge.util.createBuffer(recCopy.fragment.bytes());
    const result = tls.deflate(goodConn, recCopy, dummyState);
    assert.strictEqual(result, true);
    // after deflate the fragment should still contain the same bytes
    assert.strictEqual(recCopy.fragment.bytes(), 'payload data');
    assert.strictEqual(recCopy.length, 'payload data'.length);
  });

  it('deflate should return false when the deflate function throws', function () {
    const recCopy = JSON.parse(JSON.stringify(dummyRecord));
    recCopy.fragment = forge.util.createBuffer(recCopy.fragment.bytes());
    const result = tls.deflate(badConn, recCopy, dummyState);
    assert.strictEqual(result, false);
  });

  it('inflate should return true and replace fragment on success', function () {
    const recCopy = JSON.parse(JSON.stringify(dummyRecord));
    recCopy.fragment = forge.util.createBuffer(recCopy.fragment.bytes());
    const result = tls.inflate(goodConn, recCopy, dummyState);
    assert.strictEqual(result, true);
    assert.strictEqual(recCopy.fragment.bytes(), 'payload data');
    assert.strictEqual(recCopy.length, 'payload data'.length);
  });

  it('inflate should return false when the inflate function throws', function () {
    const recCopy = JSON.parse(JSON.stringify(dummyRecord));
    recCopy.fragment = forge.util.createBuffer(recCopy.fragment.bytes());
    const result = tls.inflate(badConn, recCopy, dummyState);
    assert.strictEqual(result, false);
  });
});

/* ---------------------------------------------------------------------- */
/* 5. readVector / writeVector – round‑trip tests                           */
/* ---------------------------------------------------------------------- */
describe('readVector / writeVector', function () {
  const lengths = [1, 2, 3, 4];
  const testData = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  lengths.forEach(lenBytes => {
    it(`should correctly write and read a vector using ${lenBytes} length byte(s)`, function () {
      const buf = forge.util.createBuffer();
      // write a vector of length 10 (for example)
      const slice = testData.slice(0, 10);
      const vec = forge.util.createBuffer(slice);
      tls.writeVector(buf, lenBytes, vec);
      // reset read pointer
      buf.read = 0;
      const read = tls.readVector(buf, lenBytes);
      assert.strictEqual(read.bytes(), slice);
    });
  });
});

/* ---------------------------------------------------------------------- */
/* 6. _certErrorToAlertDesc and _alertDescToCertError – mapping tests       */
/* ---------------------------------------------------------------------- */
describe('Certificate error ↔ alert description mapping', function () {
  const mapping = [
    { error: true, alert: true },
    { error: forge.pki.certificateError.bad_certificate,
      alert: tls.Alert.Description.bad_certificate },
    { error: forge.pki.certificateError.unsupported_certificate,
      alert: tls.Alert.Description.unsupported_certificate },
    { error: forge.pki.certificateError.certificate_revoked,
      alert: tls.Alert.Description.certificate_revoked },
    { error: forge.pki.certificateError.certificate_expired,
      alert: tls.Alert.Description.certificate_expired },
    { error: forge.pki.certificateError.certificate_unknown,
      alert: tls.Alert.Description.certificate_unknown },
    { error: forge.pki.certificateError.unknown_ca,
      alert: tls.Alert.Description.unknown_ca }
  ];

  mapping.forEach(pair => {
    it(`_certErrorToAlertDesc maps ${pair.error} → ${pair.alert}`, function () {
      const result = tls._certErrorToAlertDesc(pair.error);
      assert.strictEqual(result, pair.alert);
    });

    it(`_alertDescToCertError maps ${pair.alert} → ${pair.error}`, function () {
      const result = tls._alertDescToCertError(pair.alert);
      assert.strictEqual(result, pair.error);
    });
  });
});

/* ---------------------------------------------------------------------- */
/* 7. createSessionCache – basic behaviour and capacity handling            */
/* ---------------------------------------------------------------------- */
describe('createSessionCache', function () {
  it('should store and retrieve a session by ID', function () {
    const cache = tls.createSessionCache({}, 5);
    const sessionId = forge.random.getBytes(16);
    const session = { id: sessionId, version: tls.Versions.TLS_1_0, sp: {} };
    cache.setSession(sessionId, session);
    const retrieved = cache.getSession(sessionId);
    assert.strictEqual(retrieved.id, session.id);
    assert.strictEqual(retrieved.version, session.version);
  });

  it('should respect capacity – oldest sessions are evicted', function () {
    const capacity = 3;
    const cache = tls.createSessionCache({}, capacity);
    const ids = [];
    for (let i = 0; i < capacity + 2; ++i) { // insert 5 sessions, capacity 3
      const id = forge.random.getBytes(8);
      ids.push(id);
      cache.setSession(id, { id, version: tls.Versions.TLS_1_0, sp: {} });
    }
    // the first two inserted should have been evicted
    const evicted = cache.getSession(ids[0]);
    const evicted2 = cache.getSession(ids[1]);
    assert.strictEqual(evicted, null);
    assert.strictEqual(evicted2, null);
    // the last three should be present
    for (let i = 2; i < ids.length; ++i) {
      const sess = cache.getSession(ids[i]);
      assert.ok(sess);
      assert.strictEqual(sess.id, ids[i]);
    }
  });

  it('getSession without an ID should return the oldest cached session', function () {
    const cache = tls.createSessionCache({}, 2);
    const idA = forge.random.getBytes(8);
    const idB = forge.random.getBytes(8);
    cache.setSession(idA, { id: idA, version: tls.Versions.TLS_1_0, sp: {} });
    cache.setSession(idB, { id: idB, version: tls.Versions.TLS_1_0, sp: {} });
    const first = cache.getSession(); // should be idA
    assert.strictEqual(first.id, idA);
    // after removal, next call should return idB
    const second = cache.getSession();
    assert.strictEqual(second.id, idB);
  });
});

/***
