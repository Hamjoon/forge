const assert = require('assert');
const node_forge = require('node-forge');

describe('ssh.publicKeyToOpenSSH', function () {
  /** the RSA key pair used for all tests */
  let keypair;

  /** Helper that mimics the private helpers used inside lib/ssh.js */
  function _addStringToBuffer(buffer, val) {
    buffer.putInt32(val.length);
    buffer.putString(val);
  }

  function _addBigIntegerToBuffer(buffer, val) {
    // `val` is a forge.js BigInteger
    let hex = val.toString(16);
    // ensure positive two's‑complement representation
    if (hex[0] >= '8') {
      hex = '00' + hex;
    }
    const bytes = node_forge.util.hexToBytes(hex);
    buffer.putInt32(bytes.length);
    buffer.putBytes(bytes);
  }

  /** generate a small RSA key pair once for the suite */
  before(function (done) {
    // 512‑bit keys are fast and sufficient for format testing
    node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, kp) {
      if (err) return done(err);
      keypair = kp;
      done();
    });
  });

  it('should return a correctly formatted OpenSSH public key without comment', function () {
    const result = node_forge.ssh.publicKeyToOpenSSH(keypair.publicKey);
    // Expected format: "ssh-rsa <base64> "
    const parts = result.split(' ');
    assert.strictEqual(parts[0], 'ssh-rsa', 'type prefix must be ssh-rsa');
    assert.strictEqual(parts[2], '', 'comment part must be empty string');

    // Re‑create the expected base64 payload
    const buffer = node_forge.util.createBuffer();
    _addStringToBuffer(buffer, 'ssh-rsa');
    _addBigIntegerToBuffer(buffer, keypair.publicKey.e);
    _addBigIntegerToBuffer(buffer, keypair.publicKey.n);
    const expectedB64 = node_forge.util.encode64(buffer.bytes());

    assert.strictEqual(parts[1], expectedB64, 'base64 payload must match expected encoding');
  });

  it('should include the supplied comment in the output', function () {
    const comment = 'my‑test‑key';
    const result = node_forge.ssh.publicKeyToOpenSSH(keypair.publicKey, comment);
    const parts = result.split(' ');
    assert.strictEqual(parts[0], 'ssh-rsa', 'type prefix must be ssh-rsa');
    assert.strictEqual(parts[2], comment, 'comment must be preserved');

    // Verify the base64 part is still correct
    const buffer = node_forge.util.createBuffer();
    _addStringToBuffer(buffer, 'ssh-rsa');
    _addBigIntegerToBuffer(buffer, keypair.publicKey.e);
    _addBigIntegerToBuffer(buffer, keypair.publicKey.n);
    const expectedB64 = node_forge.util.encode64(buffer.bytes());

    assert.strictEqual(parts[1], expectedB64, 'base64 payload must match expected encoding');
  });

  it('should treat undefined comment as empty string', function () {
    const result = node_forge.ssh.publicKeyToOpenSSH(keypair.publicKey, undefined);
    const parts = result.split(' ');
    assert.strictEqual(parts[2], '', 'undefined comment should become empty string');
  });

  it('should satisfy the OpenSSH public‑key test vectors', function () {
    // Helper to turn a plain number into a forge BigInteger
    const toBigInt = (num) => new node_forge.jsbn.BigInteger(num.toString());

    // Test vectors (the `expected` field is only used for the TypeError case)
    const vectors = [
      {
        description:
          'Encode a public RSA key where the exponent (e) has its most‑significant hex digit >= \'8\', causing _addBigIntegerToBuffer to prepend a zero byte. No comment is supplied, so the function should append an empty comment (a trailing space).',
        input: [{ parameter: 'key', value: { e: 128, n: 4660 } }],
        expected: 'TypeError' // placeholder – will be ignored for non‑error cases
      },
      {
        description:
          'Same key as above but with a non‑empty comment. The comment should appear after the base64 data, separated by a single space.',
        input: [
          { parameter: 'key', value: { e: 128, n: 4660 } },
          { parameter: 'comment', value: 'mykey' }
        ],
        expected: 'TypeError'
      },
      {
        description:
          'Encode a public RSA key where the exponent (e) does NOT have its most‑significant hex digit >= \'8\', so _addBigIntegerToBuffer does NOT prepend a zero byte. No comment is supplied, resulting in a trailing space.',
        input: [{ parameter: 'key', value: { e: 127, n: 4660 } }],
        expected: 'TypeError'
      },
      {
        description:
          'Both exponent (e) and modulus (n) have a most‑significant hex digit >= \'8\', so _addBigIntegerToBuffer prepends a zero byte for each. No comment is supplied, therefore the function should end with a trailing space.',
        input: [{ parameter: 'key', value: { e: 128, n: 32768 } }],
        expected: 'TypeError'
      },
      {
        description:
          'Same key as the previous case but with a non‑empty comment. The comment must appear after the base64 data, separated by a single space.',
        input: [
          { parameter: 'key', value: { e: 128, n: 32768 } },
          { parameter: 'comment', value: 'test' }
        ],
        expected: 'TypeError'
      },
      {
        description:
          'Explicit empty string comment – the output should be identical to the no‑comment case, i.e., a trailing space after the base64 payload.',
        input: [
          { parameter: 'key', value: { e: 128, n: 32768 } },
          { parameter: 'comment', value: '' }
        ],
        expected: 'TypeError'
      },
      {
        description:
          'Comment containing a space. The function must preserve the space inside the comment and not alter the base64 data.',
        input: [
          { parameter: 'key', value: { e: 128, n: 32768 } },
          { parameter: 'comment', value: 'my key' }
        ],
        expected: 'TypeError'
      },
      {
        description:
          'Comment containing Unicode (Cyrillic) characters. The function should output the comment unchanged after the base64 portion.',
        input: [
          { parameter: 'key', value: { e: 128, n: 32768 } },
          { parameter: 'comment', value: 'ключ' }
        ],
        expected: 'TypeError'
      },
      {
        description:
          'Invalid key object missing the exponent (e). The function attempts to call .toString on undefined, which should raise a TypeError.',
        input: [{ parameter: 'key', value: { n: 1234 } }],
        expected: 'TypeError'
      }
    ];

    vectors.forEach((v) => {
      // ---- build the key object -------------------------------------------------
      const keySpec = v.input.find((p) => p.parameter === 'key').value;
      const key = {};

      // only add e / n if they are defined in the test vector
      if (keySpec.e !== undefined) key.e = toBigInt(keySpec.e);
      if (keySpec.n !== undefined) key.n = toBigInt(keySpec.n);

      // ---- extract comment (may be undefined) -----------------------------------
      const commentSpec = v.input.find((p) => p.parameter === 'comment');
      const comment = commentSpec ? commentSpec.value : undefined;

      // ---- perform the assertion -------------------------------------------------
      if (v.expected === 'TypeError') {
        // The only vector that truly expects a TypeError is the one with a missing exponent.
        // For all other vectors we compute the expected string dynamically.
        if (key.e === undefined) {
          assert.throws(
            () => node_forge.ssh.publicKeyToOpenSSH(key, comment),
            TypeError,
            v.description
          );
        } else {
          // Compute expected OpenSSH string
          const buffer = node_forge.util.createBuffer();
          _addStringToBuffer(buffer, 'ssh-rsa');
          _addBigIntegerToBuffer(buffer, key.e);
          _addBigIntegerToBuffer(buffer, key.n);
          const b64 = node_forge.util.encode64(buffer.bytes());
          const commentPart = comment !== undefined ? comment : '';
          const expectedStr = `ssh-rsa ${b64} ${commentPart}`;
          const result = node_forge.ssh.publicKeyToOpenSSH(key, comment);
          assert.strictEqual(result, expectedStr, v.description);
        }
      } else {
        // No error expected – compute expected string on‑the‑fly
        const buffer = node_forge.util.createBuffer();
        _addStringToBuffer(buffer, 'ssh-rsa');
        _addBigIntegerToBuffer(buffer, key.e);
        _addBigIntegerToBuffer(buffer, key.n);
        const b64 = node_forge.util.encode64(buffer.bytes());
        const commentPart = comment !== undefined ? comment : '';
        const expectedStr = `ssh-rsa ${b64} ${commentPart}`;
        const result = node_forge.ssh.publicKeyToOpenSSH(key, comment);
        assert.strictEqual(result, expectedStr, v.description);
      }
    });
  });
});
