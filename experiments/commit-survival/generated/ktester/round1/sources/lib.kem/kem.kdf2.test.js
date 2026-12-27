const assert = require('assert');
const node_forge = require('node-forge');

function mockMd(digestLength) {
  return {
    digestLength,
    _buf: '',
    start() {
      this._buf = '';
    },
    update(data) {
      this._buf += data;
    },
    digest() {
      const self = this;
      return {
        // Return the first `len` bytes of the buffered data; if `len` is
        // omitted return the whole buffer (mirrors forge's API).
        getBytes(len) {
          if (len === undefined) {
            return self._buf;
          }
          return self._buf.slice(0, len);
        }
      };
    }
  };
}
function mockMdMissingMethods() {
  return {
    digestLength: 8,
    // no start()
    update(data) {
      this._buf = (this._buf || '') + data;
    },
    digest() {
      const self = this;
      return {
        getBytes(len) {
          return (self._buf || '').slice(0, len);
        }
      };
    }
  };
}
function mockMdNoDigestLength() {
  return {
    start() { this._buf = ''; },
    update(data) { this._buf += data; },
    digest() {
      const self = this;
      return {
        getBytes(len) { return self._buf.slice(0, len); }
      };
    }
    // note: no `digestLength` property
  };
}

describe('kem.kdf2', function () {
  let md; // message‑digest instance used by the KDFs
  const x = 'test‑input‑bytes'; // deterministic input string
  const keyLen = 32; // request 32‑byte key

  // Helper that reproduces the KDF algorithm independently of the
  // implementation under test.  It is deliberately written in the test
  // file so the expectations are not derived from the code being exercised.
  function expectedKdf(md, x, length, counterStart) {
    const digestLength = md.digestLength;
    const k = Math.ceil(length / digestLength) + counterStart;
    let key = Buffer.alloc(0);

    for (let i = counterStart; i < k; ++i) {
      // I2OSP(i,4) – 4‑byte big‑endian representation of the counter
      const c = Buffer.alloc(4);
      c.writeInt32BE(i, 0);

      // hash the concatenation of x and the counter bytes
      md.start();
      md.update(x + c.toString('binary'));
      const hash = md.digest();
      const hashBytes = hash.getBytes(digestLength);
      key = Buffer.concat([key, Buffer.from(hashBytes, 'binary')]);
    }

    // truncate to the exact requested length
    return key.slice(0, length).toString('binary');
  }

  before(function () {
    // Create a SHA‑256 digest object once for all tests.
    md = node_forge.md.sha256.create();
  });

  beforeEach(function () {
    // Reset the digest before each test to ensure a clean state.
    md.start();
  });

  afterEach(function () {
    // No per‑test cleanup needed.
  });

  after(function () {
    // No global cleanup needed.
  });

  it('should generate a key of the requested length', function () {
    const kdf = new node_forge.kem.kdf2(md);
    const key = kdf.generate(x, keyLen);
    assert.strictEqual(key.length, keyLen, 'generated key has the correct length');
  });

  it('should produce the same result as an independent implementation', function () {
    const kdf = new node_forge.kem.kdf2(md);
    const actual = kdf.generate(x, keyLen);
    const expected = expectedKdf(md, x, keyLen, 1); // counterStart = 1 for KDF2
    assert.strictEqual(actual, expected, 'KDF2 output matches the reference implementation');
  });

  it('should differ from KDF1 for the same input', function () {
    const kdf1 = new node_forge.kem.kdf1(md);
    const kdf2 = new node_forge.kem.kdf2(md);
    const key1 = kdf1.generate(x, keyLen);
    const key2 = kdf2.generate(x, keyLen);
    assert.notStrictEqual(key1, key2, 'KDF1 and KDF2 produce different keys');
  });

  it('first hash block uses counter = 1 (KDF2) and counter = 0 (KDF1)', function () {
    // Compute the first block manually for both counter values.
    const firstBlockKdf2 = (function () {
      const c = Buffer.alloc(4);
      c.writeInt32BE(1, 0);
      md.start();
      md.update(x + c.toString('binary'));
      return md.digest().getBytes(md.digestLength);
    })();

    const firstBlockKdf1 = (function () {
      const c = Buffer.alloc(4);
      c.writeInt32BE(0, 0);
      md.start();
      md.update(x + c.toString('binary'));
      return md.digest().getBytes(md.digestLength);
    })();

    const kdf2 = new node_forge.kem.kdf2(md);
    const fullKey2 = kdf2.generate(x, md.digestLength);
    const firstBytes2 = fullKey2.slice(0, md.digestLength);
    assert.strictEqual(firstBytes2, firstBlockKdf2, 'KDF2 first block matches expected hash');

    const kdf1 = new node_forge.kem.kdf1(md);
    const fullKey1 = kdf1.generate(x, md.digestLength);
    const firstBytes1 = fullKey1.slice(0, md.digestLength);
    assert.strictEqual(firstBytes1, firstBlockKdf1, 'KDF1 first block matches expected hash');
  });

  // Removed undefined test case block that referenced `tc`.
});
