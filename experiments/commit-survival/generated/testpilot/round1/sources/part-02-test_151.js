let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.cfb.prototype.encrypt', function(done) {
    const forge = node_forge;

    // Helper to create a zero‑filled buffer of given length
    const zeroBuf = (len) => forge.util.createBuffer('\x00'.repeat(len));

    // -----------------------------------------------------------------------
    // 1. Test that encrypt returns true for empty input and does not modify output
    // -----------------------------------------------------------------------
    // Forge expects the key and IV as raw byte strings, not ByteStringBuffer objects.
    const key = '\x00'.repeat(16);               // 128‑bit zero key (raw string)
    const iv  = '\x00'.repeat(16);               // 128‑bit zero IV (raw string)

    const cipherEmpty = forge.cipher.createCipher('AES-CFB', key);
    cipherEmpty.start({ iv: iv });
    const modeEmpty = cipherEmpty.mode;

    const emptyIn  = forge.util.createBuffer('');
    const emptyOut = forge.util.createBuffer();
    const retEmpty = modeEmpty.encrypt(emptyIn, emptyOut, false);
    assert.strictEqual(retEmpty, true, 'Empty input should return true');
    assert.strictEqual(emptyOut.length(), 0, 'No output should be produced for empty input');

    // -----------------------------------------------------------------------
    // 2. Full‑block encryption (16 bytes) – output length must equal input length
    // -----------------------------------------------------------------------
    const cipherFull = forge.cipher.createCipher('AES-CFB', key);
    cipherFull.start({ iv: iv });
    const modeFull = cipherFull.mode;

    const fullPlain = forge.util.createBuffer('A'.repeat(16)); // 16‑byte block
    const fullOut   = forge.util.createBuffer();
    modeFull.encrypt(fullPlain, fullOut, true);
    assert.strictEqual(fullOut.length(), 16, 'Full‑block output length should be 16');
    assert.strictEqual(modeFull._partialBytes, 0, 'No partial bytes after full‑block encrypt');

    // -----------------------------------------------------------------------
    // 3. Partial‑block handling – first call produces partial output,
    //    second call (with finish) completes the block and resets state.
    // -----------------------------------------------------------------------
    const cipherPartial = forge.cipher.createCipher('AES-CFB', key);
    cipherPartial.start({ iv: iv });
    const modePartial = cipherPartial.mode;

    // First encrypt with 6 bytes (partial block)
    const partialPlain = forge.util.createBuffer('ABCDEF'); // 6 bytes
    const partialOut1   = forge.util.createBuffer();
    modePartial.encrypt(partialPlain, partialOut1, false);
    assert.strictEqual(partialOut1.length(), 6, 'Partial output length should match input length');
    assert.ok(modePartial._partialBytes > 0, 'Partial bytes should be recorded');

    // Determine how many bytes are still needed to complete the block
    const needed = modePartial._partialBytes; // should be 6 for this case
    // Provide exactly that many bytes (zero‑filled) and finish
    const filler = zeroBuf(needed);
    const partialOut2 = forge.util.createBuffer();
    modePartial.encrypt(filler, partialOut2, true);
    assert.strictEqual(partialOut2.length(), needed, 'Second call should output the remaining bytes');
    assert.strictEqual(modePartial._partialBytes, 0, 'Partial bytes should be cleared after finish');

    done();
  });
});