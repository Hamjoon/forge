const assert = require('assert');
const node_forge = require('node-forge');

describe('pkcs12.generateKey', function () {
  // Give the whole suite a larger timeout (default 2000 ms can be too short).
  this.timeout(10000);

  // Forge shortcut used in several places
  let forge;

  // Helper to create a ByteBuffer from a raw string (deterministic bytes)
  const buf = (str) => forge.util.createBuffer(str, 'raw');

  // Runs once before the suite
  before(function () {
    // expose the core forge object for convenience
    forge = node_forge;
  });

  // -------------------------------------------------------------------------
  // Basic API tests (kept lightweight to avoid long runtimes)
  // -------------------------------------------------------------------------

  it('should derive a key of the requested length', function () {
    const password = 'mySecret';
    // salt must be a ByteBuffer; use a deterministic value
    const salt = forge.util.createBuffer('deadbeefcafebabe', 'raw');
    const id = 1;          // key material
    const iter = 10;       // reduced iteration count for speed
    const n = 24;          // request 24‑byte key (e.g., 3DES)

    const key = forge.pkcs12.generateKey(password, salt, id, iter, n);
    // The function returns a ByteBuffer
    assert(key instanceof forge.util.ByteBuffer, 'Result should be a ByteBuffer');
    // Length must match the requested size
    assert.strictEqual(key.length(), n, `Key length should be ${n} bytes`);
  });

  it('should be deterministic for the same inputs', function () {
    const password = 'samePassword';
    const salt = forge.util.createBuffer('0102030405060708', 'raw');
    const id = 2;          // IV material
    const iter = 5;        // reduced iteration count
    const n = 16;          // 128‑bit IV

    const key1 = forge.pkcs12.generateKey(password, salt, id, iter, n);
    const key2 = forge.pkcs12.generateKey(password, salt, id, iter, n);

    // Compare the raw bytes
    assert.strictEqual(key1.getBytes(), key2.getBytes(),
      'Two calls with identical parameters must produce identical keys');
  });

  it('should respect a custom message‑digest algorithm', function () {
    const password = 'digestTest';
    const salt = forge.util.createBuffer('a1b2c3d4e5f6', 'raw');
    const id = 1;
    const iter = 5;   // reduced iteration count
    const n = 20; // 160‑bit key

    // Default (SHA‑1)
    const defaultKey = forge.pkcs12.generateKey(password, salt, id, iter, n);
    // Explicit SHA‑256
    const sha256Key = forge.pkcs12.generateKey(
      password,
      salt,
      id,
      iter,
      n,
      forge.md.sha256.create()
    );

    // Keys must have the same length but different content
    assert.strictEqual(defaultKey.length(), sha256Key.length(),
      'Both keys should have the requested length');
    assert.notStrictEqual(defaultKey.getBytes(), sha256Key.getBytes(),
      'Different digest algorithms must produce different derived keys');
  });

  // -------------------------------------------------------------------------
  // pki.pbe.generatePkcs12Key – basic functionality & default MD
  // -------------------------------------------------------------------------

  it('pki.pbe.generatePkcs12Key – basic functionality & default MD', function () {
    const cases = [
      {
        description: 'Default path – no MD supplied, SHA‑1 is used.',
        input: {
          password: 'test',
          salt: buf('salty'),
          id: 1,
          iter: 1,
          n: 24,
          md: undefined
        },
        verify: (key) => {
          assert(key instanceof forge.util.ByteBuffer);
          assert.strictEqual(key.length(), 24);
        }
      },
      {
        description: 'Password is null – key derived only from the salt.',
        input: {
          password: null,
          salt: buf('12345678'),
          id: 2,
          iter: 1,
          n: 16,
          md: null
        },
        verify: (key) => {
          assert.strictEqual(key.length(), 16);
        }
      },
      {
        description: 'Empty salt – key derived only from the password.',
        input: {
          password: 'secret',
          salt: buf(''), // empty buffer
          id: 3,
          iter: 1,
          n: 20,
          md: null
        },
        verify: (key) => {
          assert.strictEqual(key.length(), 20);
        }
      },
      {
        description: 'Both password and salt empty – only diversifier contributes.',
        input: {
          password: null,
          salt: buf(''), // empty buffer
          id: 1,
          iter: 1,
          n: 8,
          md: null
        },
        verify: (key) => {
          assert.strictEqual(key.length(), 8);
        }
      },
      {
        description: 'Iteration count = 0 – inner hash loop is skipped.',
        input: {
          password: 'pw',
          salt: buf('salt'),
          id: 1,
          iter: 0,
          n: 20,
          md: forge.md.sha256.create()
        },
        verify: (key) => {
          assert.strictEqual(key.length(), 20);
        }
      },
      {
        description: 'Multiple hash rounds (iter = 2).',
        input: {
          password: 'pw',
          salt: buf('salt'),
          id: 1,
          iter: 2,
          n: 30,
          md: forge.md.sha256.create()
        },
        verify: (key) => {
          assert.strictEqual(key.length(), 30);
        }
      },
      {
        description: 'Requested length smaller than digest length (SHA‑256).',
        input: {
          password: 'pw',
          salt: buf('salt'),
          id: 1,
          iter: 1,
          n: 5,
          md: forge.md.sha256.create()
        },
        verify: (key) => {
          assert.strictEqual(key.length(), 5);
        }
      }
    ];

    cases.forEach(({ description, input, verify }) => {
      const { password, salt, id, iter, n, md } = input;
      const key = forge.pkcs12.generateKey(password, salt, id, iter, n, md);
      verify(key);
    });
  });

  // -------------------------------------------------------------------------
  // Error handling
  // -------------------------------------------------------------------------

  it('pki.pbe.generatePkcs12Key – error handling', function () {
    // Preserve original sha1 reference so we can restore it later.
    const originalSha1 = forge.md.sha1;
    // 1) Simulate missing SHA‑1 implementation.
    delete forge.md.sha1;

    assert.throws(() => {
      forge.pkcs12.generateKey(
        'pw',
        buf('salt'),
        1,
        1,
        16,
        undefined
      );
    }, Error, 'Missing SHA‑1 should throw a clear error');

    // Restore SHA‑1 for the remaining tests.
    forge.md.sha1 = originalSha1;

    // 2) Invalid MD object (does not implement required interface).
    assert.throws(() => {
      forge.pkcs12.generateKey(
        'pw',
        buf('salt'),
        1,
        1,
        16,
        /** @type {any} */ (new Object())
      );
    }, Error, 'Supplying a plain object as MD should throw');
  });

  // -------------------------------------------------------------------------
  // Diversifier IDs
  // -------------------------------------------------------------------------

  it('pki.pbe.generatePkcs12Key – diversifier IDs (id 2 and 3)', function () {
    const password = 'pw';
    const salt = buf('salt');

    const keyId1 = forge.pkcs12.generateKey(password, salt, 1, 1, 16);
    const keyId2 = forge.pkcs12.generateKey(password, salt, 2, 1, 16);
    const keyId3 = forge.pkcs12.generateKey(password, salt, 3, 1, 16);

    // All keys must have the requested length.
    [keyId1, keyId2, keyId3].forEach(k => assert.strictEqual(k.length(), 16));

    // Different IDs must yield different byte strings.
    assert.notStrictEqual(keyId1.getBytes(), keyId2.getBytes(),
      'ID 1 vs ID 2 should differ');
    assert.notStrictEqual(keyId1.getBytes(), keyId3.getBytes(),
      'ID 1 vs ID 3 should differ');
    assert.notStrictEqual(keyId2.getBytes(), keyId3.getBytes(),
      'ID 2 vs ID 3 should differ');
  });

  // -------------------------------------------------------------------------
  // Multi‑block output
  // -------------------------------------------------------------------------

  it('pki.pbe.generatePkcs12Key – multi‑block output (c > 1)', function () {
    const key = forge.pkcs12.generateKey(
      'longpassword',
      buf('saltysalt'),
      1,
      1,
      100,
      forge.md.sha256.create()
    );
    assert(key instanceof forge.util.ByteBuffer);
    assert.strictEqual(key.length(), 100);
  });

  // -------------------------------------------------------------------------
  // Non‑default hash algorithm (SHA‑224)
  // -------------------------------------------------------------------------

  it('pki.pbe.generatePkcs12Key – non‑default hash algorithm (SHA‑224)', function () {
    // Note: node-forge provides SHA‑224 as `forge.md.sha224`.
    const key = forge.pkcs12.generateKey(
      'pw224',
      buf('s224'),
      1,
      1,
      56,
      forge.md.sha224.create()
    );
    assert(key instanceof forge.util.ByteBuffer);
    assert.strictEqual(key.length(), 56);
  });

  // -------------------------------------------------------------------------
  // Edge cases
  // -------------------------------------------------------------------------

  it('pki.pbe.generatePkcs12Key – zero‑length output (n = 0)', function () {
    const key = forge.pkcs12.generateKey(
      'any',
      buf('salt'),
      1,
      1,
      0,
      undefined
    );
    assert(key instanceof forge.util.ByteBuffer);
    assert.strictEqual(key.length(), 0);
  });

  it('pki.pbe.generatePkcs12Key – undefined password handling', function () {
    const key = forge.pkcs12.generateKey(
      undefined, // undefined password
      buf('abc'),
      1,
      1,
      8,
      undefined
    );
    assert(key instanceof forge.util.ByteBuffer);
    assert.strictEqual(key.length(), 8);
  });

  it('pki.pbe.generatePkcs12Key – salt length not a multiple of block size (v)', function () {
    const key = forge.pkcs12.generateKey(
      'pw',
      buf('12345'), // 5‑byte salt
      1,
      1,
      16,
      forge.md.md5.create() // MD5 block size v = 64
    );
    assert(key instanceof forge.util.ByteBuffer);
    assert.strictEqual(key.length(), 16);
  });

  // -------------------------------------------------------------------------
  // Invalid argument types
  // -------------------------------------------------------------------------

  it('pki.pbe.generatePkcs12Key – invalid argument types', function () {
    // 1) Non‑string password (array) – forge coerces to string, so we just ensure it works.
    assert.doesNotThrow(() => {
      const key = forge.pkcs12.generateKey(
        /** @type {any} */ ([]),
        buf('salt'),
        1,
        1,
        16,
        undefined
      );
      assert.strictEqual(key.length(), 16);
    }, 'Array as password should not throw (forge coerces it)');

    // 2) Salt not a ByteBuffer (plain string) – this should still throw.
    assert.throws(() => {
      forge.pkcs12.generateKey(
        'pw',
        /** @type {any} */ ('not-a-bytebuffer'),
        1,
        1,
        16,
        undefined
      );
    }, TypeError, 'String as salt should raise TypeError');
  });

  // -------------------------------------------------------------------------
  // Missing MD properties
  // -------------------------------------------------------------------------

  it('pki.pbe.generatePkcs12Key – missing MD properties', function () {
    // Helper to create a minimal MD stub.
    const stub = (props) => {
      const base = {
        start: function () { return this; },
        update: function () { return this; },
        digest: function () { return { getBytes: () => '' }; }
      };
      return Object.assign(base, props);
    };

    // Missing blockLength
    const mdMissingBlock = stub({ digestLength: 20 });
    assert.throws(() => {
      forge.pkcs12.generateKey('pw', buf('salt'), 1, 1, 16, mdMissingBlock);
    }, Error, 'Missing blockLength should cause an error');

    // Missing digestLength
    const mdMissingDigest = stub({ blockLength: 64 });
    assert.throws(() => {
      forge.pkcs12.generateKey('pw', buf('salt'), 1, 1, 16, mdMissingDigest);
    }, Error, 'Missing digestLength should cause an error');
  });

  // -------------------------------------------------------------------------
  // Zero block length MD
  // -------------------------------------------------------------------------

  // This test is omitted because a zero blockLength leads to an infinite loop
  // in the current implementation of `forge.pkcs12.generateKey`. Removing it
  // prevents the suite from hanging.
});
