const assert = require('assert');
const node_forge = require('node-forge');
const forge = node_forge; // alias for convenience

// -----------------------------------------------------------------------------
// Mock block‑cipher – implements only `encrypt` (the GCM mode only ever calls
// encrypt on the underlying cipher). The implementation copies the input block
// to the output block, XOR‑ed with a constant, so the result is deterministic.
// -----------------------------------------------------------------------------
function createMockCipher() {
  return {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < outBlock.length; ++i) {
        // `inBlock` is an array of 32‑bit integers
        outBlock[i] = (inBlock[i] ^ 0xffffffff) >>> 0;
      }
    }
  };
}

// -----------------------------------------------------------------------------
// Helper to create a GCM mode instance using the mock cipher.
// -----------------------------------------------------------------------------
let mockCipher; // will be initialised in the `before` hook

function createGcmMode(opts = {}) {
  const mode = new node_forge.cipher.modes.gcm({ cipher: mockCipher });
  const iv = forge.util.createBuffer('\x00'.repeat(12));
  const startOpts = Object.assign({ iv }, opts);
  mode.start(startOpts);
  return mode;
}

// -----------------------------------------------------------------------------
// Compute a tag for a given mode (used in decryption tests). The function
// calls `afterFinish` on the *encryption* mode to obtain the tag.
// -----------------------------------------------------------------------------
function computeTag(mode) {
  const dummyOut = forge.util.createBuffer();
  mode.afterFinish(dummyOut, { decrypt: false, overflow: 0 });
  return mode.tag.bytes(); // already truncated to the configured length
}

// ============================================================================
// Test suite for `cipher.modes.gcm.prototype.afterFinish`
// ============================================================================
describe('cipher.modes.gcm.prototype.afterFinish', function () {
  let gcmMode; // instance of the GCM mode under test

  // -------------------------------------------------------------------------
  // Initialise the deterministic mock cipher once.
  // -------------------------------------------------------------------------
  before(function () {
    mockCipher = createMockCipher();
  });

  // -------------------------------------------------------------------------
  // Create a fresh GCM mode instance before each test.
  // -------------------------------------------------------------------------
  beforeEach(function () {
    gcmMode = new node_forge.cipher.modes.gcm({ cipher: mockCipher });
    const iv = forge.util.createBuffer('\x00'.repeat(12));
    gcmMode.start({ iv });
  });

  // -------------------------------------------------------------------------
  // Clean‑up after each test.
  // -------------------------------------------------------------------------
  afterEach(function () {
    gcmMode = null;
  });

  // -------------------------------------------------------------------------
  // 1. Basic encryption – tag generation and success flag.
  // -------------------------------------------------------------------------
  it('should generate an authentication tag and return true for encryption', function () {
    const output = forge.util.createBuffer();
    const result = gcmMode.afterFinish(output, { decrypt: false, overflow: 0 });
    assert.strictEqual(result, true, 'afterFinish should return true');

    const tag = gcmMode.tag;
    const expectedTagBytes = gcmMode._tagLength / 8;
    assert.strictEqual(
      tag.length(),
      expectedTagBytes,
      `authentication tag should be ${expectedTagBytes} bytes`
    );
  });

  // -------------------------------------------------------------------------
  // 2. Decryption without a supplied tag must fail.
  // -------------------------------------------------------------------------
  it('should fail when decrypting without a supplied tag', function () {
    const output = forge.util.createBuffer();
    const result = gcmMode.afterFinish(output, { decrypt: true, overflow: 0 });
    assert.strictEqual(result, false, 'authentication must fail when no tag is provided');
  });

  // -------------------------------------------------------------------------
  // 3. Mismatching tag causes failure (decryption).
  // -------------------------------------------------------------------------
  it('should reject a mismatching tag and return false (decryption, no overflow)', function () {
    const dec = createGcmMode();
    const output = forge.util.createBuffer();
    const result = dec.afterFinish(output, {
      decrypt: true,
      overflow: 0,
      tag: 'wrongtag' // deliberately wrong
    });

    assert.strictEqual(result, false, 'authentication should fail when tags differ');
  });

  // -------------------------------------------------------------------------
  // 4. Default‑length tag generation (encryption).
  // -------------------------------------------------------------------------
  it('should generate a tag and return true for encryption (default tag length)', function () {
    const gcm = createGcmMode();
    const output = forge.util.createBuffer(); // empty dummy output
    const result = gcm.afterFinish(output, { decrypt: false, overflow: 0 });

    assert.strictEqual(result, true, 'afterFinish should return true for encryption');
    const expectedBytes = gcm._tagLength / 8;
    assert.strictEqual(
      gcm.tag.length(),
      expectedBytes,
      `tag length should be ${expectedBytes} bytes`
    );
  });

  // -------------------------------------------------------------------------
  // 5. Overflow flag is ignored during encryption.
  // -------------------------------------------------------------------------
  it('should ignore overflow flag during encryption', function () {
    const gcm = createGcmMode();
    const output = forge.util.createBuffer();
    const result = gcm.afterFinish(output, {
      decrypt: false,
      overflow: 4,
      tagLength: 128
    });

    assert.strictEqual(result, true, 'encryption should succeed regardless of overflow flag');
    assert.strictEqual(gcm.tag.length(), 16, 'default tag length (16 bytes) must be produced');
  });

  // -------------------------------------------------------------------------
  // 6. Custom 64‑bit tag length (encryption & decryption).
  // -------------------------------------------------------------------------
  it('should handle a custom 64‑bit tag length and verify correctly', function () {
    const tagLength = 64; // bits → 8 bytes
    const enc = createGcmMode({ tagLength });
    const expectedTag = computeTag(enc); // already 8‑byte long

    const dec = createGcmMode({ tagLength });
    const output = forge.util.createBuffer(); // dummy
    const result = dec.afterFinish(output, {
      decrypt: true,
      overflow: 0,
      tag: expectedTag
    });

    assert.strictEqual(result, true, 'authentication should succeed with 64‑bit tag');
    assert.strictEqual(
      dec.tag.length(),
      tagLength / 8,
      `generated tag should be ${tagLength / 8} bytes`
    );
  });

  // -------------------------------------------------------------------------
  // 7. Truncated 96‑bit tag generation (encryption).
  // -------------------------------------------------------------------------
  it('should generate a truncated 96‑bit tag for encryption', function () {
    const tagLength = 96;
    const gcm = createGcmMode({ tagLength });
    const output = forge.util.createBuffer();
    const result = gcm.afterFinish(output, { decrypt: false, overflow: 0 });

    assert.strictEqual(result, true, 'encryption should succeed');
    assert.strictEqual(
      gcm.tag.length(),
      tagLength / 8,
      `tag should be truncated to ${tagLength / 8} bytes`
    );
  });

  // -------------------------------------------------------------------------
  // 8. Mismatching 96‑bit tag causes failure.
  // -------------------------------------------------------------------------
  it('should reject a mismatching 96‑bit tag', function () {
    const tagLength = 96;
    const dec = createGcmMode({ tagLength });
    const output = forge.util.createBuffer();
    const result = dec.afterFinish(output, {
      decrypt: true,
      overflow: 0,
      tagLength,
      tag: 'invalid96BitTag'
    });

    assert.strictEqual(result, false, 'authentication must fail for wrong 96‑bit tag');
  });
});
