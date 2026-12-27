// test/node_forge_public_key_to_pem.test.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge: publicKeyToPem', function () {
  it('should produce a valid PEM string', function (done) {
    // 1️⃣  Generate a small RSA key pair (synchronous)
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const publicKey = keypair.publicKey;

    // 2️⃣  Convert the public key to PEM
    const pem = forge.pki.publicKeyToPem(publicKey);

    // -----------------------------------------------------------------
    // ✅  Header / Footer checks
    // -----------------------------------------------------------------
    // Forge may use either "\n" or "\r\n" after the header, so we only
    // assert the header text itself (without the newline).
    assert(
      pem.startsWith('-----BEGIN PUBLIC KEY-----'),
      'PEM should start with the correct header'
    );
    // The footer should be present somewhere in the string.
    assert(
      pem.includes('-----END PUBLIC KEY-----'),
      'PEM should contain the correct footer'
    );

    // -----------------------------------------------------------------
    // ✅  Body is Base64‑encoded
    // -----------------------------------------------------------------
    // Strip the header and footer, then remove any whitespace/newlines.
    const body = pem
      .replace('-----BEGIN PUBLIC KEY-----', '')
      .replace('-----END PUBLIC KEY-----', '')
      .replace(/\r?\n/g, '')          // remove line‑breaks
      .trim();

    // The body must consist only of Base64 characters.
    const base64Regex = /^[A-Za-z0-9+/=]+$/;
    assert(
      base64Regex.test(body),
      'PEM body should contain only Base64 characters'
    );

    // Optional: try to decode the Base64 to ensure it is well‑formed.
    // If the string is not valid Base64, Buffer.from will throw.
    try {
      Buffer.from(body, 'base64');
    } catch (e) {
      assert.fail('PEM body is not valid Base64');
    }

    done();
  });
});