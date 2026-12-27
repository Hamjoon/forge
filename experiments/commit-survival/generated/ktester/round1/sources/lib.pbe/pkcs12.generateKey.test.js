const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');
function bbToHex(bb) {
  // `getBytes` consumes the buffer, so clone first.
  return forge.util.bytesToHex(bb.clone().getBytes());
}
function resolveDigest(expr) {
  if (!expr) return null;
  // Very small parser – only the patterns used in the test data.
  if (expr === 'forge.md.sha256.create()') return forge.md.sha256.create();
  if (expr === 'forge.md.sha224.create()') return forge.md.sha224.create();
  if (expr === 'forge.md.sha384.create()') return forge.md.sha384.create();
  if (expr === 'forge.md.sha512.create()') return forge.md.sha512.create();
  // For deliberately invalid strings we return a dummy object so that the
  // test can trigger the expected error.
  if (expr === 'invalidDigestObject') return { bogus: true };
  if (expr === 'customMdMissingDigestLength') return { blockLength: 64, start: () => {}, update: () => {}, digest: () => ({ getBytes: () => '' }) };
  if (expr === 'customMdZeroBlockLength') return { digestLength: 20, blockLength: 0, start: () => {}, update: () => {}, digest: () => ({ getBytes: () => '' }) };
  if (expr === 'customMdZeroDigestLength') return { digestLength: 0, blockLength: 64, start: () => {}, update: () => {}, digest: () => ({ getBytes: () => '' }) };
  // Fallback – treat as raw expression (unsafe but acceptable for test data)
  // eslint-disable-next-line no-eval
  return eval(expr);
}
function makeSalt(value, asHex = true) {
  if (asHex) {
    // Convert hex to raw bytes.
    const bytes = forge.util.hexToBytes(value);
    return forge.util.createBuffer(bytes);
  }
  // Return a plain string (used to provoke a TypeError in error tests).
  return value;
}
const testCases = [
  // -----------------------------------------------------------------------
  // Successful derivations (length & deterministic checks)
  // -----------------------------------------------------------------------
  {
    description: 'Default MD (SHA‑1) with deterministic output',
    input: {
      password: 'password123',
      salt: 'a1b2c3d4e5f6a7b8',
      id: 1,
      iter: 1,
      n: 32,
      md: null
    },
    expect: { length: 32, deterministic: true }
  },
  {
    description: 'SHA‑256 digest produces different output',
    input: {
      password: 'password123',
      salt: 'a1b2c3d4e5f6a7b8',
      id: 1,
      iter: 1,
      n: 32,
      md: 'forge.md.sha256.create()'
    },
    expect: { length: 32, differentFromDefault: true }
  },
  {
    description: 'Null password – only salt & ID contribute',
    input: {
      password: null,
      salt: 'deadbeef',
      id: 2,
      iter: 1,
      n: 16,
      md: null
    },
    expect: { length: 16 }
  },
  {
    description: 'Empty password & salt – all‑zero output (ID = 3, n = 8)',
    input: {
      password: '',
      salt: '',
      id: 3,
      iter: 1,
      n: 8,
      md: null
    },
    expect: { length: 8, allZero: true }
  },
  {
    description: 'Higher iteration count changes output',
    input: {
      password: 'p@ssw0rd!',
      salt: '0011223344556677',
      id: 1,
      iter: 2,
      n: 24,
      md: null
    },
    expect: { length: 24, differentFromIter1: true }
  },
  {
    description: 'Custom SHA‑256 digest, length 32',
    input: {
      password: 'test',
      salt: 'deadbeef',
      id: 1,
      iter: 1,
      n: 32,
      md: 'forge.md.sha256.create()'
    },
    expect: { length: 32, differentFromSHA1: true }
  },
  {
    description: 'Zero‑length request returns empty buffer',
    input: {
      password: 'test',
      salt: 'abcd',
      id: 1,
      iter: 1,
      n: 0,
      md: null
    },
    expect: { length: 0 }
  },
  {
    description: 'Unicode password handling (UTF‑16 conversion)',
    input: {
      password: 'päßwörd😀',
      salt: 'cafebabe12345678',
      id: 1,
      iter: 1,
      n: 24,
      md: null
    },
    expect: { length: 24 }
  },
  {
    description: 'SHA‑224 digest, length matches digest size (28 bytes)',
    input: {
      password: 'password123',
      salt: '0011223344556677',
      id: 1,
      iter: 1,
      n: 28,
      md: 'forge.md.sha224.create()'
    },
    expect: { length: 28 }
  },
  {
    description: 'ID = 2 (IV) with non‑empty password & salt',
    input: {
      password: 'secret',
      salt: 'deadbeefdeadbeef',
      id: 2,
      iter: 1,
      n: 16,
      md: null
    },
    expect: { length: 16 }
  },
  {
    description: 'ID = 3 (MAC) with default SHA‑1',
    input: {
      password: 'macKey',
      salt: '0123456789abcdef',
      id: 3,
      iter: 1,
      n: 20,
      md: null
    },
    expect: { length: 20 }
  },
  {
    description: 'High iteration count (1000) produces deterministic but distinct output',
    input: {
      password: 'password123',
      salt: 'a1b2c3d4e5f6a7b8',
      id: 1,
      iter: 1000,
      n: 16,
      md: null
    },
    expect: { length: 16, differentFromIter1: true }
  },
  {
    description: 'Empty salt, password only',
    input: {
      password: 'onlyPassword',
      salt: '',
      id: 1,
      iter: 1,
      n: 20,
      md: null
    },
    expect: { length: 20 }
  },
  {
    description: 'ID = 0 (diversifier byte 0) works',
    input: {
      password: 'pwd',
      salt: 'abcd',
      id: 0,
      iter: 1,
      n: 16,
      md: null
    },
    expect: { length: 16 }
  },

  // -----------------------------------------------------------------------
  // Expected error conditions
  // -----------------------------------------------------------------------
  {
    description: 'Invalid digest object should throw',
    input: {
      password: 'test',
      salt: 'abcd',
      id: 1,
      iter: 1,
      n: 20,
      md: 'invalidDigestObject'
    },
    expectError: /Unsupported PRF algorithm|Unknown hash algorithm/
  },
  {
    description: 'Negative n should be rejected',
    input: {
      password: 'test',
      salt: 'a1b2c3d4e5f6a7b8',
      id: 1,
      iter: 1,
      n: -5,
      md: null
    },
    expectError: /negative|invalid/i
  },
  {
    description: 'Digest missing digestLength property',
    input: {
      password: 'test',
      salt: 'a1b2c3d4e5f6a7b8',
      id: 1,
      iter: 1,
      n: 16,
      md: 'customMdMissingDigestLength'
    },
    expectError: /digestLength/
  },
  {
    description: 'Digest with blockLength zero',
    input: {
      password: 'test',
      salt: 'a1b2c3d4e5f6a7b8',
      id: 1,
      iter: 1,
      n: 16,
      md: 'customMdZeroBlockLength'
    },
    expectError: /blockLength/
  },
  {
    description: 'Digest with digestLength zero',
    input: {
      password: 'test',
      salt: 'a1b2c3d4e5f6a7b8',
      id: 1,
      iter: 1,
      n: 16,
      md: 'customMdZeroDigestLength'
    },
    expectError: /digestLength/
  },
  {
    description: 'Non‑string password (number) throws TypeError',
    input: {
      password: 12345,
      salt: 'a1b2c3d4e5f6a7b8',
      id: 1,
      iter: 1,
      n: 16,
      md: null
    },
    expectError: /password|charCodeAt/
  },
  {
    description: 'Salt not a ByteBuffer (plain string) throws TypeError',
    input: {
      password: 'test',
      salt: 'plainString', // will be passed as a raw string, not a ByteBuffer
      id: 1,
      iter: 1,
      n: 16,
      md: null
    },
    expectError: /length|at/
  },
  {
    description: 'Non‑numeric ID (string) throws error',
    input: {
      password: 'test',
      salt: 'a1b2c3d4e5f6a7b8',
      id: '1', // string instead of number
      iter: 1,
      n: 16,
      md: null
    },
    expectError: /fillWithByte|numeric/
  }
];

describe('pkcs12.generateKey', function () {
  // Helper to convert a ByteBuffer to a hex string for easier comparison
  function bbToHex(bb) {
    return node_forge.util.bytesToHex(bb.getBytes());
  }

  // Fixed test vectors
  const password = 'testPassword';
  const saltBytes = node_forge.util.createBuffer('deadbeef'); // arbitrary salt
  const idKey = 1;   // key material
  const idIV = 2;    // IV material
  const iter = 5;    // small iteration count for speed
  const keyLen = 20; // SHA‑1 digest length

  let keyResult, ivResult;

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // Generate a key (id = 1) and an IV (id = 2) with the same parameters
    keyResult = node_forge.pkcs12.generateKey(password, saltBytes, idKey, iter, keyLen);
    ivResult  = node_forge.pkcs12.generateKey(password, saltBytes, idIV,  iter, keyLen);
  });

  afterEach(function () {
    // Clear references – not strictly necessary but keeps the test tidy
    keyResult = null;
    ivResult = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should return a ByteBuffer of the requested length', function () {
    assert(keyResult instanceof node_forge.util.ByteBuffer, 'Result should be a ByteBuffer');
    assert.strictEqual(keyResult.length(), keyLen, 'Key length should match requested length');
  });

  it('should produce deterministic output for identical inputs', function () {
    const repeat = node_forge.pkcs12.generateKey(password, saltBytes, idKey, iter, keyLen);
    assert.strictEqual(bbToHex(keyResult), bbToHex(repeat), 'Repeated calls must yield identical keys');
  });

  it('should generate different material for different IDs', function () {
    // The key (id=1) and IV (id=2) must differ
    assert.notStrictEqual(bbToHex(keyResult), bbToHex(ivResult), 'Different IDs must produce different outputs');
  });

  it('should respect a custom message‑digest (e.g., SHA‑256)', function () {
    const sha256 = node_forge.md.sha256.create(); // custom MD instance
    const len256 = 32; // SHA‑256 digest length
    const result256 = node_forge.pkcs12.generateKey(password, saltBytes, idKey, iter, len256, sha256);
    assert.strictEqual(result256.length(), len256, 'Result length must match the custom digest length');
    // Ensure the output differs from the default SHA‑1 derived key
    assert.notStrictEqual(bbToHex(keyResult), bbToHex(result256), 'SHA‑256 derived key must differ from SHA‑1 derived key');
  });

  it('should throw when an unsupported digest is supplied', function () {
    // Forge does not provide a dummy digest, so we simulate by passing null
    assert.throws(() => {
      node_forge.pkcs12.generateKey(password, saltBytes, idKey, iter, keyLen, null);
    }, /Unknown hash algorithm/);
  });

    it(title, function () {
            assert.throws(() => {
              forge.pkcs12.generateKey(password, saltBuf, id, iter, n, mdObj);
            }, tc.expectError);
          });
});
