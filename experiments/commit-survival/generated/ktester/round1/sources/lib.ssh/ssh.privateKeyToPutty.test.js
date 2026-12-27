const assert = require('assert');
const node_forge = require('node-forge');

describe('ssh.privateKeyToPutty', function () {
  // RSA key pair that will be reused across tests
  let keyPair = null;

  // Generate a small RSA key pair once before all tests run.
  // Using 512‑bit keys keeps the test fast while still providing all
  // required RSA components (e, n, d, p, q, qInv).
  before(function (done) {
    this.timeout(5000); // allow extra time for key generation
    node_forge.pki.rsa.generateKeyPair(
      { bits: 512, e: 0x10001 },
      function (err, kp) {
        if (err) return done(err);
        keyPair = kp;
        done();
      }
    );
  });

  it('should generate an unencrypted Putty PPK when no passphrase is supplied', function () {
    const ppk = node_forge.ssh.privateKeyToPutty(keyPair.privateKey);

    // Basic header checks
    assert.ok(
      ppk.startsWith('PuTTY-User-Key-File-2: ssh-rsa\r\n'),
      'Missing or malformed header line'
    );
    assert.ok(
      ppk.includes('Encryption: none\r\n'),
      'Encryption line should be "none" for unencrypted keys'
    );
    assert.ok(
      ppk.includes('Comment: \r\n'),
      'Comment line should be present (empty when not supplied)'
    );

    // Presence of line‑count markers
    assert.match(ppk, /Public-Lines: \d+\r\n/, 'Missing Public-Lines count');
    assert.match(
      ppk,
      /\r\nPrivate-Lines: \d+\r\n/,
      'Missing Private-Lines count'
    );

    // MAC line – SHA‑1 digest rendered as 40‑character hex string
    assert.match(
      ppk,
      /Private-MAC: [a-f0-9]{40}\r\n/,
      'Missing or malformed Private-MAC line'
    );
  });

  it('should encrypt the private key when a passphrase is supplied and include the comment', function () {
    const comment = 'my test key';
    const passphrase = 's3cr3t';
    const ppk = node_forge.ssh.privateKeyToPutty(
      keyPair.privateKey,
      passphrase,
      comment
    );

    // Encryption algorithm should now be aes256-cbc
    assert.ok(
      ppk.includes('Encryption: aes256-cbc\r\n'),
      'Encryption line should indicate aes256-cbc when a passphrase is used'
    );

    // Comment should be echoed back verbatim
    assert.ok(
      ppk.includes(`Comment: ${comment}\r\n`),
      'Comment line does not contain the supplied comment'
    );

    // MAC line must still be present and correctly formatted
    assert.match(
      ppk,
      /Private-MAC: [a-f0-9]{40}\r\n/,
      'Missing or malformed Private-MAC line'
    );
  });

  it('should throw errors for malformed inputs', function () {
    const malformedCases = [
      {
        description: 'no arguments',
        args: []
      },
      {
        description: 'null privateKey',
        args: [null]
      },
      {
        description: 'invalid privateKey object',
        args: [{}, 'pass']
      }
      // Note: node-forge coerces non‑string comments to strings rather than throwing,
      // so we no longer treat a non‑string comment as an error case.
    ];

    malformedCases.forEach((tc) => {
      const fn = () => node_forge.ssh.privateKeyToPutty.apply(null, tc.args);
      assert.throws(
        fn,
        Error,
        `Expected an error to be thrown for case: ${tc.description}`
      );
    });
  });
});
