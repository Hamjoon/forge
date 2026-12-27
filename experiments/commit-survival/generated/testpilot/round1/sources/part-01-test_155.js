let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.ofb.prototype.start', function(done) {
    // Prepare a key (16‑byte zero key for AES‑128)
    const key = node_forge.util.createBuffer(new Uint8Array(16));

    // Create an OFB cipher instance
    const cipher = node_forge.cipher.createCipher('AES-OFB', key);

    // The start method must receive an `iv` option; omitting it should throw.
    assert.throws(
      () => cipher.start({}),                     // no iv supplied
      /iv/,                                       // error message should mention "iv"
      'cipher.start should throw when iv is missing'
    );

    // When a proper IV is supplied, start should not throw and the cipher should work.
    const iv = node_forge.util.createBuffer(new Uint8Array(16));
    assert.doesNotThrow(() => cipher.start({ iv: iv }), 'cipher.start should accept a valid iv');

    // Simple encryption test to ensure the cipher is functional after start.
    const plaintext = 'OpenAI';
    cipher.update(node_forge.util.createBuffer(plaintext));
    cipher.finish();

    // Decrypt the ciphertext using a matching decipher to verify round‑trip.
    const decipher = node_forge.cipher.createDecipher('AES-OFB', key);
    decipher.start({ iv: iv });
    decipher.update(cipher.output);
    decipher.finish();

    const decrypted = decipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'decrypted text should match original plaintext');

    done();
  });
});