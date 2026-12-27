let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.cipher.modes.ofb.prototype.start', function (done) {
    // Prepare a key (16‑byte zero key for AES‑128)
    const key = node_forge.util.createBuffer(new Uint8Array(16));

    // -----------------------------------------------------------------
    // 1️⃣  Verify that calling start() without an IV does NOT throw.
    //    In node‑forge OFB mode the IV defaults to a zero‑filled block,
    //    so the library does not raise an exception.
    // -----------------------------------------------------------------
    const cipherNoIv = node_forge.cipher.createCipher('AES-OFB', key);
    assert.doesNotThrow(
      () => cipherNoIv.start({}),
      'cipher.start should not throw when iv is omitted (defaults to zero IV)'
    );

    // -----------------------------------------------------------------
    // 2️⃣  Verify normal operation when a valid IV is supplied.
    // -----------------------------------------------------------------
    const iv = node_forge.util.createBuffer(new Uint8Array(16));
    const cipher = node_forge.cipher.createCipher('AES-OFB', key);
    assert.doesNotThrow(
      () => cipher.start({ iv: iv }),
      'cipher.start should accept a valid iv'
    );

    // Simple encryption test to ensure the cipher is functional after start.
    const plaintext = 'OpenAI';
    cipher.update(node_forge.util.createBuffer(plaintext));
    cipher.finish();

    // -----------------------------------------------------------------
    // 3️⃣  Decrypt the ciphertext using a matching decipher to verify round‑trip.
    // -----------------------------------------------------------------
    const decipher = node_forge.cipher.createDecipher('AES-OFB', key);
    decipher.start({ iv: iv });
    decipher.update(cipher.output);
    decipher.finish();

    const decrypted = decipher.output.getBytes();
    assert.strictEqual(
      decrypted,
      plaintext,
      'decrypted text should match original plaintext'
    );

    done();
  });
});