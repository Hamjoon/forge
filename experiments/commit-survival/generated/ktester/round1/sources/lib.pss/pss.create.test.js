const assert = require('assert');
const node_forge = require('node-forge');

// -----------------------------------------------------------------------------
// Helper mocks used in several edge‑case tests
// -----------------------------------------------------------------------------
// (unchanged)
/**
 * Creates a mock message‑digest object whose .digest().getBytes() returns a
 * string of the requested length (filled with zero bytes). The object mimics
 * the minimal API used by forge's PSS implementation.
 *
 * @param {number} hLen – length of the hash output in bytes.
 * @returns {{digest: Function}}
 */
function mockDigest(hLen) {
  return {
    // forge's md objects expose a .digest() method that returns an object
    // with a .getBytes() method.
    digest: () => ({
      getBytes: () => '\x00'.repeat(hLen)
    })
  };
}

/**
 * Creates a mock MGF object. The generated mask is either all zero bytes,
 * or can be customised via the optional generator callback.
 *
 * @param {Function} [generator] – optional function(seed, len) returning a mask.
 * @returns {{generate: Function}}
 */
function mockMgf(generator) {
  return {
    generate: (seed, len) => {
      if (typeof generator === 'function') {
        return generator(seed, len);
      }
      return '\x00'.repeat(len);
    }
  };
}

// -----------------------------------------------------------------------------
// Real objects used in one of the tests
// -----------------------------------------------------------------------------
const realMd = node_forge.md.sha256.create();
const realMgf = node_forge.mgf.mgf1.create(node_forge.md.sha256.create());

// -----------------------------------------------------------------------------
// Test suite
// -----------------------------------------------------------------------------
describe('pss.create', function () {
  // shared objects for the suite
  let md;   // message‑digest instance
  let mgf;  // mask‑generation‑function instance
  const message = 'The quick brown fox jumps over the lazy dog';
  const modBits = 1024; // typical RSA key size for the tests

  // -------------------------------------------------------------------------
  // Suite level initialization
  // -------------------------------------------------------------------------
  before(function () {
    // create a SHA‑256 digest and an MGF1 based on the same hash
    md = node_forge.md.sha256.create();
    mgf = node_forge.mgf.mgf1.create(node_forge.md.sha256.create());
  });

  // -------------------------------------------------------------------------
  // Per‑test preparation
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // reset the digest for every test so we start from a clean state
    md.start();
    md.update(message);
  });

  // -------------------------------------------------------------------------
  // Tests
  // -------------------------------------------------------------------------
  it('should return an object exposing encode and verify methods', function () {
    const pss = node_forge.pss.create({ md, mgf, saltLength: 20 });
    assert.ok(pss);
    assert.strictEqual(typeof pss.encode, 'function');
    assert.strictEqual(typeof pss.verify, 'function');
  });

  it('should encode a message and verify the signature using generated salt', function () {
    const pss = node_forge.pss.create({ md, mgf, saltLength: 20 });

    // compute the message hash *before* calling encode (encode consumes the md)
    const mHash = md.digest().getBytes();

    // create a fresh digest instance for the encode step
    const freshMd = node_forge.md.sha256.create();
    freshMd.start();
    freshMd.update(message);

    // encode the digest
    const em = pss.encode(freshMd, modBits);

    // verification should succeed
    const ok = pss.verify(mHash, em, modBits);
    assert.strictEqual(ok, true);
  });

  it('should encode and verify correctly when a concrete salt is supplied', function () {
    // create a deterministic salt (20 bytes of 0xAA)
    const saltBytes = String.fromCharCode(0xAA).repeat(20);
    const saltBuf = node_forge.util.createBuffer(saltBytes);

    const pss = node_forge.pss.create({ md, mgf, salt: saltBuf });

    // compute hash before encode
    const mHash = md.digest().getBytes();

    // fresh digest for encoding
    const freshMd = node_forge.md.sha256.create();
    freshMd.start();
    freshMd.update(message);

    const em = pss.encode(freshMd, modBits);

    const ok = pss.verify(mHash, em, modBits);
    assert.strictEqual(ok, true);
  });

  it('should throw when neither salt nor saltLength is provided', function () {
    assert.throws(() => {
      node_forge.pss.create({ md, mgf });
    }, /Salt length not specified/);
  });

  it('should throw when provided salt length does not match the actual salt', function () {
    const badSalt = node_forge.util.createBuffer('short'); // length 5
    assert.throws(() => {
      node_forge.pss.create({ md, mgf, salt: badSalt, saltLength: 10 });
    }, /Given salt length does not match length of given salt/);
  });

  it('should throw when neither salt nor saltLength is provided (real objects)', function () {
    assert.throws(() => {
      node_forge.pss.create({ md: realMd, mgf: realMgf });
    }, /Salt length not specified/);
  });

  it('should throw when called via legacy three‑argument style without a salt length', function () {
    const mockMd = mockDigest(20);
    const mockMgfInst = mockMgf();
    // legacy style is not supported; we pass an options object without saltLength
    assert.throws(() => {
      node_forge.pss.create({ md: mockMd, mgf: mockMgfInst });
    }, /Salt length not specified/);
  });

  it('encode should throw when the modulus is too small for the given hash', function () {
    // Use a real SHA‑1 instance (hLen = 20) which provides the required .start()
    const realSha1 = node_forge.md.sha1.create();
    const pss = node_forge.pss.create({ md: realSha1, mgf: mockMgf(), saltLength: 0 });

    // 8‑bit modulus → emLen = 1, which is < hLen + sLen + 2 (22)
    assert.throws(() => {
      pss.encode(realSha1, 8);
    }, /Message is too long to encrypt/);
  });

  it('verify should throw when the modulus is too small (inconsistent parameters)', function () {
    const mockMd = mockDigest(20);
    const mockMgfInst = mockMgf();
    const pss = node_forge.pss.create({ md: mockMd, mgf: mockMgfInst, saltLength: 0 });
    const mHash = '\x00'.repeat(20);
    // For an 8‑bit modulus the encoded message length is 1 byte.
    const em = '\xBC';
    assert.throws(() => {
      pss.verify(mHash, em, 8);
    }, /Inconsistent PSS signature, 0x01 marker not found/);
  });

  it('verify should throw when the encoded message does not end with 0xBC', function () {
    const mockMd = mockDigest(20);
    const mockMgfInst = mockMgf();
    const pss = node_forge.pss.create({ md: mockMd, mgf: mockMgfInst, saltLength: 0 });

    const emLen = 22; // enough for hLen=20, sLen=0, +2
    const maskedDB = '\x00'.repeat(emLen - 20 - 1); // 1 byte for H, 1 for 0xBC
    const H = '\x00'.repeat(20);
    const badEm = maskedDB + H + '\x00'; // last byte NOT 0xBC

    const mHash = '\x00'.repeat(20);
    assert.throws(() => {
      pss.verify(mHash, badEm, 177); // 177 bits → emLen = 22
    }, /Encoded message does not end in 0xBC/);
  });

  it('verify should throw when bits beyond keysize are not zero', function () {
    const mockMd = mockDigest(20);
    // MGF that returns all‑zero mask – the content of the mask does not matter
    const pss = node_forge.pss.create({ md: mockMd, mgf: mockMgf(), saltLength: 0 });

    // Use a non‑multiple‑of‑8 modulus size so that there is a leading‑bit check.
    const modulusBits = 1023; // 1 extra bit beyond the 1024‑bit boundary
    const emLen = Math.ceil(modulusBits / 8); // still 128 bytes

    // Build a DB whose most‑significant bit is set (0x80) to trigger the check.
    const db = String.fromCharCode(0x80) +
      '\x00'.repeat(emLen - 20 - 2 - 1) + // padding zeros
      '\x01'; // 0x01 marker
    const H = '\x00'.repeat(20);
    const em = db + H + String.fromCharCode(0xbc);

    const mHash = '\x00'.repeat(20);
    assert.throws(() => {
      pss.verify(mHash, em, modulusBits);
    }, /Bits beyond keysize not zero as expected/);
  });

  it('verify should throw when left‑most padding octets are not zero', function () {
    // Custom MGF that returns a mask with the first byte = 0x01, rest zero.
    const customMgf = mockMgf((seed, len) => {
      return String.fromCharCode(0x01) + '\x00'.repeat(len - 1);
    });

    const mockMd = mockDigest(20);
    const pss = node_forge.pss.create({ md: mockMd, mgf: customMgf, saltLength: 0 });

    const emLen = 128;
    // Construct a maskedDB such that after XOR with the mask we obtain a DB
    // whose first padding byte is non‑zero (0x03) and later contains the 0x01 marker.
    const maskedDB = String.fromCharCode(0x02) + // will become 0x03 after XOR with 0x01
                     '\x00'.repeat(emLen - 20 - 2 - 1) + // correct padding length
                     '\x01'; // the required 0x01 marker at the end of DB
    const H = '\x00'.repeat(20);
    const em = maskedDB + H + String.fromCharCode(0xbc);

    const mHash = '\x00'.repeat(20);
    assert.throws(() => {
      pss.verify(mHash, em, 1024);
    }, /Leftmost octets not zero as expected/);
  });

  it('verify should throw when the 0x01 marker is missing', function () {
    const mockMd = mockDigest(20);
    const pss = node_forge.pss.create({ md: mockMd, mgf: mockMgf(), saltLength: 0 });

    const emLen = 128;
    const maskedDB = '\x00'.repeat(emLen - 20 - 1); // all zero maskedDB
    const H = '\x00'.repeat(20);
    const em = maskedDB + H + String.fromCharCode(0xbc); // DB will be all zeros → no 0x01

    const mHash = '\x00'.repeat(20);
    assert.throws(() => {
      pss.verify(mHash, em, 1024);
    }, /Inconsistent PSS signature, 0x01 marker not found/);
  });
});
