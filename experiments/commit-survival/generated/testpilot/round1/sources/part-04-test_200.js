let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.pki.encryptedPrivateKeyFromPem', function(done) {
    // ----- SUCCESS CASE -----
    // Minimal DER for an empty SEQUENCE (0x30 0x00) base64‑encoded is "MAA="
    const pemSuccess = [
      '-----BEGIN ENCRYPTED PRIVATE KEY-----',
      'MAA=',
      '-----END ENCRYPTED PRIVATE KEY-----'
    ].join('\n');

    const asn1Obj = node_forge.pki.encryptedPrivateKeyFromPem(pemSuccess);
    // The returned object should be a SEQUENCE with no children.
    assert.strictEqual(asn1Obj.type, node_forge.asn1.Type.SEQUENCE);
    assert.deepStrictEqual(asn1Obj.value, []);

    // ----- WRONG HEADER TYPE -----
    const pemWrong = [
      '-----BEGIN PRIVATE KEY-----',
      'MAA=',
      '-----END PRIVATE KEY-----'
    ].join('\n');

    try {
      node_forge.pki.encryptedPrivateKeyFromPem(pemWrong);
      assert.fail('Expected an error because the PEM header type is not ENCRYPTED PRIVATE KEY');
    } catch (e) {
      assert(e instanceof Error);
      // The function attaches the offending header type to the error object.
      assert.strictEqual(e.headerType, 'PRIVATE KEY');
    }

    // ----- ENCRYPTED PROC‑TYPE HEADER -----
    const pemEncrypted = [
      '-----BEGIN ENCRYPTED PRIVATE KEY-----',
      'Proc-Type: 4,ENCRYPTED',
      '',
      'MAA=',
      '-----END ENCRYPTED PRIVATE KEY-----'
    ].join('\n');

    try {
      node_forge.pki.encryptedPrivateKeyFromPem(pemEncrypted);
      assert.fail('Expected an error because the PEM contains an ENCRYPTED proc‑type header');
    } catch (e) {
      assert(e instanceof Error);
      // The error message should mention that the PEM is encrypted.
      assert.strictEqual(e.message.includes('PEM is encrypted'), true);
    }

    done();
  });
});