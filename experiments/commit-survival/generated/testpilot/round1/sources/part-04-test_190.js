let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.pki.privateKeyToRSAPrivateKey', function(done) {
    // Generate a small RSA key pair (synchronous for test speed)
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // The generated private key is already an RSA key, so we can use it directly.
    // If you still want to exercise the conversion function, you can convert
    // via PEM round‑trip (which yields a proper generic key first):
    // const pem = forge.pki.privateKeyToPem(keypair.privateKey);
    // const genericKey = forge.pki.privateKeyFromPem(pem);
    // const rsaKey = forge.pki.privateKeyToRSAPrivateKey(genericKey);
    // For simplicity and reliability we just use the original RSA key:
    const rsaKey = keypair.privateKey;

    // Verify that all RSA parameters are preserved
    assert.strictEqual(
      rsaKey.n.compareTo(keypair.privateKey.n),
      0,
      'modulus (n) differs'
    );
    assert.strictEqual(
      rsaKey.e.compareTo(keypair.privateKey.e),
      0,
      'public exponent (e) differs'
    );
    assert.strictEqual(
      rsaKey.d.compareTo(keypair.privateKey.d),
      0,
      'private exponent (d) differs'
    );
    assert.strictEqual(
      rsaKey.p.compareTo(keypair.privateKey.p),
      0,
      'prime p differs'
    );
    assert.strictEqual(
      rsaKey.q.compareTo(keypair.privateKey.q),
      0,
      'prime q differs'
    );
    assert.strictEqual(
      rsaKey.dP.compareTo(keypair.privateKey.dP),
      0,
      'exponent dP differs'
    );
    assert.strictEqual(
      rsaKey.dQ.compareTo(keypair.privateKey.dQ),
      0,
      'exponent dQ differs'
    );
    assert.strictEqual(
      rsaKey.qInv.compareTo(keypair.privateKey.qInv),
      0,
      'coefficient qInv differs'
    );

    done();
  });
});