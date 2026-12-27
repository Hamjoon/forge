let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pss.create encode/verify with deterministic salt', function(done) {
    // Prepare a deterministic salt (20 bytes) and a SHA‑256 hash object
    const saltBytes = 'a'.repeat(20);               // 20‑byte deterministic salt
    const md = node_forge.md.sha256.create();
    md.update('message to sign');

    // Create a PSS object with explicit salt, saltLength and deterministic PRNG
    const pss = node_forge.pss.create({
      md: node_forge.md.sha256.create(),
      mgf: node_forge.mgf.mgf1.create(node_forge.md.sha256.create()),
      saltLength: 20,
      salt: node_forge.util.createBuffer(saltBytes),
      // deterministic PRNG – not actually used because we supplied a salt,
      // but included for completeness
      prng: {
        getBytesSync: function(len) {
          return '\x00'.repeat(len);
        }
      }
    });

    // NOTE: PSS encoding expects emBits = modulusBits‑1.
    // For a 1024‑bit RSA modulus this is 1023.
    const emBits = 1023;

    // Encode the signature (using a 1024‑bit RSA modulus size)
    const em = pss.encode(md, emBits);

    // Verify that the encoded message validates against the original hash
    const verified = pss.verify(md.digest().getBytes(), em, emBits);
    assert.strictEqual(verified, true, 'PSS verification should succeed');

    // Negative test: tamper with the encoded message and expect verification to fail
    const tamperedEm = em.slice(0, -1) + String.fromCharCode(0x00); // change trailing 0xBC
    const verifiedTampered = pss.verify(md.digest().getBytes(), tamperedEm, emBits);
    assert.strictEqual(verifiedTampered, false, 'PSS verification should fail for tampered data');

    done();
  });
});