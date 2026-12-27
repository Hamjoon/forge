let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

// Load the KEM module so that `forge.kem.kdf1` becomes available
require('node-forge/lib/kem');

describe('test node_forge', function () {
  it('test node_forge.kem.kdf1', function (done) {
    // Use SHA‑256 as the underlying hash
    const md = forge.md.sha256.create();

    // Create a KDF1 instance with a custom digestLength (16 bytes)
    const digestLength = 16; // truncate each hash output to 16 bytes
    const kdf = forge.kem.kdf1(md, digestLength);

    // Secret to derive a key from
    const secretStr = 'unit‑test‑secret';
    const secret = forge.util.createBuffer(secretStr, 'utf8');

    // Desired key length (in bytes)
    const keyLen = 40; // longer than one hash block to test looping

    // Derive the key using the KDF implementation
    const derived = kdf(secret, keyLen);
    const derivedBytes = derived.getBytes();

    // ---- Manual reference implementation of KDF1 ----
    function kdf1Manual(secretBuf, keyLength, hashAlg, hashOutLen) {
      let counter = 0;
      let out = '';
      while (out.length < keyLength) {
        // Create a fresh hash instance for each iteration
        const h = hashAlg.create();
        h.start();
        // Update with the secret
        h.update(secretBuf.getBytes());
        // Append 4‑byte big‑endian counter
        const c = String.fromCharCode(
          (counter >>> 24) & 0xff,
          (counter >>> 16) & 0xff,
          (counter >>> 8) & 0xff,
          counter & 0xff
        );
        h.update(c);
        // Get the digest and truncate to the requested digestLength
        out += h.digest().getBytes().slice(0, hashOutLen);
        counter++;
      }
      return out.slice(0, keyLength);
    }

    const expectedBytes = kdf1Manual(secret, keyLen, forge.md.sha256, digestLength);

    // Compare the derived key with the manually computed reference
    assert.strictEqual(
      forge.util.bytesToHex(derivedBytes),
      forge.util.bytesToHex(expectedBytes),
      'KDF1 output does not match the expected value'
    );

    done();
  });
});