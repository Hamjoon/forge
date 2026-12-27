let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.ctr.prototype.encrypt', function(done) {
    const forge = node_forge;

    // -----------------------------------------------------------------
    // Helper: create a zero‑filled binary string of given length
    // -----------------------------------------------------------------
    const zeroString = (len) => '\x00'.repeat(len);

    // Fixed key and IV (both all zeros) – must be binary strings, not Buffers
    const key = zeroString(16);
    const iv  = zeroString(16);

    // -----------------------------------------------------------------
    // 1. Full‑block test (16 bytes)
    // -----------------------------------------------------------------
    const plainFull = forge.util.createBuffer('1234567890abcdef'); // 16 bytes

    // High‑level API ciphertext (reference)
    const cipherRefFull = forge.cipher.createCipher('AES-CTR', key);
    cipherRefFull.start({ iv: iv });
    cipherRefFull.update(plainFull);
    cipherRefFull.finish();
    const expectedFull = cipherRefFull.output.getBytes();

    // Direct mode encrypt call
    const cipherModeFull = forge.cipher.createCipher('AES-CTR', key);
    cipherModeFull.start({ iv: iv });

    // Reset buffers for direct call
    const inFull  = forge.util.createBuffer('1234567890abcdef');
    const outFull = forge.util.createBuffer();

    // encrypt with finish = true to flush any partial state
    cipherModeFull.mode.encrypt(inFull, outFull, true);
    const actualFull = outFull.getBytes();

    assert.strictEqual(
      actualFull,
      expectedFull,
      'Full‑block CTR encryption mismatch'
    );

    // -----------------------------------------------------------------
    // 2. Partial‑block test (5 bytes)
    // -----------------------------------------------------------------
    const plainPart = forge.util.createBuffer('hello'); // 5 bytes

    // Reference ciphertext using high‑level API (may involve internal buffering)
    const cipherRefPart = forge.cipher.createCipher('AES-CTR', key);
    cipherRefPart.start({ iv: iv });
    cipherRefPart.update(plainPart);
    cipherRefPart.finish();
    const expectedPart = cipherRefPart.output.getBytes();

    // Direct mode encrypt: first call with data, finish = false
    const cipherModePart = forge.cipher.createCipher('AES-CTR', key);
    cipherModePart.start({ iv: iv });

    const inPart  = forge.util.createBuffer('hello');
    const outPart = forge.util.createBuffer();

    // First call – not finishing, may leave partial bytes buffered
    cipherModePart.mode.encrypt(inPart, outPart, false);
    // Second call – empty input, finish = true to flush remaining bytes
    const emptyBuf = forge.util.createBuffer('');
    cipherModePart.mode.encrypt(emptyBuf, outPart, true);

    const actualPart = outPart.getBytes();

    assert.strictEqual(
      actualPart,
      expectedPart,
      'Partial‑block CTR encryption mismatch'
    );

    done();
  });
});