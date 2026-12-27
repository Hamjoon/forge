let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.privateKeyToRSAPrivateKey', function(done) {
    // generate a small RSA key pair (fast for a unit test)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const priv = keypair.privateKey;

    // Convert the private key to an RSAPrivateKey ASN.1 structure
    const rsaAsn1 = node_forge.pki.privateKeyToRSAPrivateKey(priv);

    // Helper: convert a forge BigInteger to a byte string (big‑endian, unsigned)
    function bnToBytes(bn) {
      let hex = bn.toString(16);
      if (hex.length % 2) { hex = '0' + hex; }          // pad to full byte
      // Ensure a leading zero if the high bit would be set (positive integer)
      if (parseInt(hex.slice(0, 2), 16) & 0x80) { hex = '00' + hex; }
      return node_forge.util.hexToBytes(hex);
    }

    // The ASN.1 sequence should contain exactly 9 elements (version + 8 integers)
    assert.strictEqual(rsaAsn1.type, node_forge.asn1.Type.SEQUENCE);
    assert.strictEqual(rsaAsn1.value.length, 9);

    // 0: version (INTEGER 0)
    const versionBytes = rsaAsn1.value[0].value;
    assert.strictEqual(versionBytes, node_forge.asn1.integerToDer(0).getBytes());

    // 1: modulus (n)
    assert.strictEqual(rsaAsn1.value[1].value, bnToBytes(priv.n));
    // 2: publicExponent (e)
    assert.strictEqual(rsaAsn1.value[2].value, bnToBytes(priv.e));
    // 3: privateExponent (d)
    assert.strictEqual(rsaAsn1.value[3].value, bnToBytes(priv.d));
    // 4: prime1 (p)
    assert.strictEqual(rsaAsn1.value[4].value, bnToBytes(priv.p));
    // 5: prime2 (q)
    assert.strictEqual(rsaAsn1.value[5].value, bnToBytes(priv.q));
    // 6: exponent1 (dP)
    assert.strictEqual(rsaAsn1.value[6].value, bnToBytes(priv.dP));
    // 7: exponent2 (dQ)
    assert.strictEqual(rsaAsn1.value[7].value, bnToBytes(priv.dQ));
    // 8: coefficient (qInv)
    assert.strictEqual(rsaAsn1.value[8].value, bnToBytes(priv.qInv));

    done();
  });
});