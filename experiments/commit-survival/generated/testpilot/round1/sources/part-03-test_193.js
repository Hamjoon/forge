let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.pbe.getCipherForPKCS12PBE', function(done) {
    // OID for pbeWithSHAAnd3-KeyTripleDES-CBC (PKCS#12)
    const oid = '1.2.840.113549.1.12.1.3';

    // Simple deterministic parameters
    const salt = '12345678';   // binary string (8‑byte salt)
    const count = 1;           // iteration count (must be >= 1)
    const password = 'testPassword';

    // -----------------------------------------------------------------
    // 1️⃣  Derive the PBE parameters the way Forge expects them.
    // -----------------------------------------------------------------
    // Forge provides a helper that builds the full parameter object
    // (key, iv, algorithm, etc.) from the OID, password, salt and count.
    const pbeParams = node_forge.pki.pbe.getCipherParameters(
      oid,
      password,
      salt,
      count
    );

    // -----------------------------------------------------------------
    // 2️⃣  Create the cipher using the derived parameters.
    // -----------------------------------------------------------------
    const cipher = node_forge.pki.pbe.getCipherForPKCS12PBE(oid, pbeParams, password);

    // The returned object should be a Forge cipher with the expected algorithm.
    // For this OID the algorithm is 3DES-CBC.
    assert.strictEqual(cipher.algorithm, '3DES-CBC');

    // -----------------------------------------------------------------
    // 3️⃣  Encrypt a short message.
    // -----------------------------------------------------------------
    const plaintext = 'Hello, Forge!';
    const buffer = node_forge.util.createBuffer(plaintext, 'utf8');

    // Start the cipher – the IV is already present in `cipher.iv`.
    cipher.start({ iv: cipher.iv });
    cipher.update(buffer);
    const encryptSuccess = cipher.finish();
    assert.ok(encryptSuccess, 'Encryption should succeed');

    const encrypted = cipher.output.getBytes();

    // -----------------------------------------------------------------
    // 4️⃣  Decrypt the ciphertext using a *new* cipher instance with the
    //     same derived parameters (so we get the same key/IV).
    // -----------------------------------------------------------------
    const decipher = node_forge.pki.pbe.getCipherForPKCS12PBE(oid, pbeParams, password);
    decipher.start({ iv: decipher.iv });
    decipher.update(node_forge.util.createBuffer(encrypted, 'raw'));
    const decryptSuccess = decipher.finish();
    assert.ok(decryptSuccess, 'Decryption should succeed');

    const decrypted = decipher.output.getBytes();

    // The decrypted text should match the original plaintext.
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

    done();
  });
});