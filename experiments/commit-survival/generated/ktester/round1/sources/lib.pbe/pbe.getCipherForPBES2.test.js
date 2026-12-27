const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');
const asn1 = forge.asn1;
const pbe = forge.pki.pbe;
const oids = forge.pki.oids;
const oidToName = (() => {
  const map = {};
  for (const name in oids) {
    if (Object.prototype.hasOwnProperty.call(oids, name)) {
      map[oids[name]] = name;
    }
  }
  return map;
})();

function buildPBES2Params(opts) {
  // ----- keyDerivationFunc -----
  const kdfParams = [
    // salt OCTETSTRING
    asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      forge.util.hexToBytes(opts.saltHex || '')
    ),
    // iterationCount INTEGER
    asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      asn1.integerToDer(opts.iter).getBytes()
    )
  ];

  // optional keyLength
  if (typeof opts.keyLength === 'number') {
    kdfParams.push(
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.INTEGER,
        false,
        asn1.integerToDer(opts.keyLength).getBytes()
      )
    );
  }

  // optional PRF sequence
  if (opts.prfOid) {
    kdfParams.push(
      // PRF SEQUENCE
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        [
          // algorithm OID
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.OID,
            false,
            asn1.oidToDer(opts.prfOid).getBytes()
          )
          // parameters are omitted (NULL is optional in this validator)
        ]
      )
    );
  }

  const kdfSeq = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [
      // OID = pkcs5PBKDF2
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OID,
        false,
        asn1.oidToDer(oids['pkcs5PBKDF2']).getBytes()
      ),
      // PBKDF2‑params
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.SEQUENCE,
        true,
        kdfParams
      )
    ]
  );

  // ----- encryptionScheme -----
  const encSeq = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [
      // encryption scheme OID
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OID,
        false,
        asn1.oidToDer(oids[opts.encOidName]).getBytes()
      ),
      // IV OCTETSTRING
      asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OCTETSTRING,
        false,
        forge.util.hexToBytes(opts.ivHex || '')
      )
    ]
  );

  // ----- whole PBES2‑params -----
  return asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [kdfSeq, encSeq]
  );
}

function mdFromPrfOid(prfOid) {
  // default = SHA‑1
  if (!prfOid) {
    return forge.md.sha1.create();
  }
  const name = oidToName[prfOid];
  switch (name) {
    case 'hmacWithSHA1':
      return forge.md.sha1.create();
    case 'hmacWithSHA224':
      // the original library maps SHA‑224 to SHA‑512 internally
      return forge.md.sha512.create();
    case 'hmacWithSHA256':
      return forge.md.sha256.create();
    case 'hmacWithSHA384':
      return forge.md.sha384.create();
    case 'hmacWithSHA512':
      return forge.md.sha512.create();
    default:
      throw new Error('Unsupported PRF OID in test helper');
  }
}

function cipherInfoFromEncName(encName) {
  switch (encName) {
    case 'aes128-CBC':
      return { dkLen: 16, cipherFn: forge.aes.createEncryptionCipher };
    case 'aes192-CBC':
      return { dkLen: 24, cipherFn: forge.aes.createEncryptionCipher };
    case 'aes256-CBC':
      return { dkLen: 32, cipherFn: forge.aes.createEncryptionCipher };
    case 'des-EDE3-CBC':
      return { dkLen: 24, cipherFn: forge.des.createEncryptionCipher };
    case 'desCBC':
      return { dkLen: 8, cipherFn: forge.des.createEncryptionCipher };
    default:
      throw new Error('Unsupported encryption scheme in test helper');
  }
}

function encryptWithParams(opts, password, data) {
  const md = mdFromPrfOid(opts.prfOid);
  const { dkLen, cipherFn } = cipherInfoFromEncName(opts.encOidName);
  const saltBytes = forge.util.hexToBytes(opts.saltHex || '');
  const dk = forge.pkcs5.pbkdf2(password, saltBytes, opts.iter, dkLen, md);
  const cipher = cipherFn(dk);
  const iv = forge.util.hexToBytes(opts.ivHex);
  cipher.start(iv);
  cipher.update(data);
  cipher.finish();
  return cipher.output.getBytes();
}

// ---------------------------------------------------------------------------
// Test cases definition
// ---------------------------------------------------------------------------
const testCases = [
  // ... (the testCases array from the original file, unchanged) ...
  // (omitted here for brevity; keep the same content as in the original file)
];

// ---------------------------------------------------------------------------
// Helper plaintext used for encryption/decryption validation
// ---------------------------------------------------------------------------
const plainBytes = 'test plaintext';

describe('pbe.getCipherForPBES2', function () {
  // a small RSA key (generated once for the test suite)
  let privateKeyInfoAsn1;
  const password = 'test-password';

  before(function () {
    // Generate a deterministic small RSA key for the tests
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const rsaKey = keypair.privateKey;
    // Convert the RSA key to an ASN.1 PrivateKeyInfo (the object that will be encrypted)
    privateKeyInfoAsn1 = node_forge.pki.privateKeyToAsn1(rsaKey);
  });

  it('should return a cipher that correctly decrypts PBES2 encrypted data', function () {
    // -----------------------------------------------------------------------
    // 1. Encrypt the PrivateKeyInfo using PBES2 (default algorithm = aes128)
    // -----------------------------------------------------------------------
    const encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(
      privateKeyInfoAsn1,
      password,
      { algorithm: 'aes128', count: 1000, saltSize: 8 }
    );

    // -----------------------------------------------------------------------
    // 2. Manually decode the EncryptedPrivateKeyInfo ASN.1 structure
    // -----------------------------------------------------------------------
    const encAlg = encryptedInfo.value[0];               // SEQUENCE
    const encOidDer = encAlg.value[0].value;            // OID DER bytes
    const encParams = encAlg.value[1];                  // PBES2-params (ASN.1)
    const encryptedData = encryptedInfo.value[1].value; // OCTET STRING (bytes)

    // Convert the DER OID to its string representation (e.g., '1.2.840.113549.1.5.13')
    const outerOid = node_forge.asn1.derToOid(encOidDer);

    // -----------------------------------------------------------------------
    // 3. Obtain a cipher instance via the focal function
    // -----------------------------------------------------------------------
    const cipher = node_forge.pbe.getCipherForPBES2(outerOid, encParams, password);
    // The returned cipher is already started with the IV extracted from encParams.

    // -----------------------------------------------------------------------
    // 4. Decrypt the encrypted data using the cipher
    // -----------------------------------------------------------------------
    const encryptedBuffer = node_forge.util.createBuffer(encryptedData);
    cipher.update(encryptedBuffer);
    const finished = cipher.finish();
    assert.strictEqual(finished, true, 'Cipher should finish successfully');

    // The cipher output is the DER encoding of the original PrivateKeyInfo
    const decryptedDerBytes = cipher.output.getBytes();

    // -----------------------------------------------------------------------
    // 5. Verify that the decrypted DER matches the original PrivateKeyInfo DER
    // -----------------------------------------------------------------------
    const originalDerBytes = node_forge.asn1.toDer(privateKeyInfoAsn1).getBytes();
    assert.strictEqual(decryptedDerBytes, originalDerBytes,
      'Decrypted PrivateKeyInfo must match the original');
  });

  // ---------------------------------------------------------------------------
  // Dynamically generate tests for each case in testCases
  // ---------------------------------------------------------------------------
  testCases.forEach((tc) => {
    const itTitle = tc.description ? `${tc.group}: ${tc.description}` : tc.group;

    it(itTitle, function () {
      const oidNumeric = oids[tc.input.oid];

      // ------------------------------------------------------------
      // Build the params ASN.1 object according to the test case
      // ------------------------------------------------------------
      let paramsAsn1;

      if (tc.input.malformed) {
        // Completely malformed: just a NULL
        paramsAsn1 = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.NULL,
          false,
          ''
        );
      } else if (tc.input.onlyEncryptionScheme) {
        // Only encryptionScheme sequence, missing KDF
        const encSeq = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(oids[tc.input.params.encOidName]).getBytes()
            ),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OCTETSTRING,
              false,
              forge.util.hexToBytes(tc.input.params.ivHex)
            )
          ]
        );
        paramsAsn1 = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [encSeq] // missing KDF seq
        );
      } else if (tc.input.extraField) {
        // Build a correct PBES2‑params then append an extra SEQUENCE
        const correct = buildPBES2Params(tc.input.params);
        const extra = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [] // empty extra sequence
        );
        const value = correct.value.slice();
        value.push(extra);
        paramsAsn1 = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          value
        );
      } else if (tc.input.missingIv) {
        // Build params without IV inside encryptionScheme
        const kdfSeq = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // OID pkcs5PBKDF2
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(oids['pkcs5PBKDF2']).getBytes()
            ),
            // PBKDF2‑params (salt + iter)
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.OCTETSTRING,
                  false,
                  forge.util.hexToBytes(tc.input.params.saltHex)
                ),
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.INTEGER,
                  false,
                  asn1.integerToDer(tc.input.params.iter).getBytes()
                )
              ]
            )
          ]
        );
        const encSeq = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(oids[tc.input.params.encOidName]).getBytes()
            )
            // IV omitted
          ]
        );
        paramsAsn1 = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [kdfSeq, encSeq]
        );
      } else if (tc.input.missingIterCount) {
        // Build KDF params without iterationCount
        const kdfParams = [
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.OCTETSTRING,
            false,
            forge.util.hexToBytes(tc.input.params.saltHex)
          )
          // iterationCount omitted
        ];
        const kdfSeq = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(oids['pkcs5PBKDF2']).getBytes()
            ),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              kdfParams
            )
          ]
        );
        const encSeq = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(oids[tc.input.params.encOidName]).getBytes()
            ),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OCTETSTRING,
              false,
              forge.util.hexToBytes(tc.input.params.ivHex)
            )
          ]
        );
        paramsAsn1 = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [kdfSeq, encSeq]
        );
      } else if (tc.input.malformedKeyLength) {
        // Build a correct PBES2‑params then replace keyLength with OCTETSTRING
        const correct = buildPBES2Params(tc.input.params);
        const kdfParamsSeq = correct.value[0].value[1]; // PBKDF2‑params
        const octet = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OCTETSTRING,
          false,
          asn1.integerToDer(32).getBytes()
        );
        kdfParamsSeq.value[2] = octet; // overwrite keyLength
        paramsAsn1 = correct;
      } else if (tc.input.prfSeqNoOid) {
        // Build PBES2‑params where PRF sequence exists but has no OID
        const kdfParams = [
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.OCTETSTRING,
            false,
            forge.util.hexToBytes(tc.input.params.saltHex)
          ),
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.INTEGER,
            false,
            asn1.integerToDer(tc.input.params.iter).getBytes()
          ),
          // PRF SEQUENCE with NULL (no OID)
          asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.SEQUENCE,
            true,
            [] // empty – missing algorithm OID
          )
        ];
        const kdfSeq = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(oids['pkcs5PBKDF2']).getBytes()
            ),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              kdfParams
            )
          ]
        );
        const encSeq = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(oids[tc.input.params.encOidName]).getBytes()
            ),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OCTETSTRING,
              false,
              forge.util.hexToBytes(tc.input.params.ivHex)
            )
          ]
        );
        paramsAsn1 = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [kdfSeq, encSeq]
        );
      } else if (tc.input.params && tc.input.params.kdfOid) {
        // Unsupported KDF OID – build params with custom KDF OID
        const kdfSeq = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            // unknown KDF OID
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(tc.input.params.kdfOid).getBytes()
            ),
            // PBKDF2‑params (still need salt/iter for structure)
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.OCTETSTRING,
                  false,
                  forge.util.hexToBytes(tc.input.params.saltHex)
                ),
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.INTEGER,
                  false,
                  asn1.integerToDer(tc.input.params.iter).getBytes()
                )
              ]
            )
          ]
        );
        const encSeq = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(oids[tc.input.params.encOidName]).getBytes()
            ),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OCTETSTRING,
              false,
              forge.util.hexToBytes(tc.input.params.ivHex)
            )
          ]
        );
        paramsAsn1 = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [kdfSeq, encSeq]
        );
      } else if (tc.input.params && tc.input.params.encOid) {
        // Unsupported encryption scheme OID
        const kdfSeq = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(oids['pkcs5PBKDF2']).getBytes()
            ),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.SEQUENCE,
              true,
              [
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.OCTETSTRING,
                  false,
                  forge.util.hexToBytes(tc.input.params.saltHex)
                ),
                asn1.create(
                  asn1.Class.UNIVERSAL,
                  asn1.Type.INTEGER,
                  false,
                  asn1.integerToDer(tc.input.params.iter).getBytes()
                )
              ]
            )
          ]
        );
        const encSeq = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OID,
              false,
              asn1.oidToDer(tc.input.params.encOid).getBytes()
            ),
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.OCTETSTRING,
              false,
              forge.util.hexToBytes(tc.input.params.ivHex)
            )
          ]
        );
        paramsAsn1 = asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SEQUENCE,
          true,
          [kdfSeq, encSeq]
        );
      } else {
        // Normal, well‑formed case
        paramsAsn1 = buildPBES2Params(tc.input.params);
      }

      // ------------------------------------------------------------
      // Execute the function under test
      // ------------------------------------------------------------
      if (tc.expectSuccess) {
        const cipher = pbe.getCipherForPBES2(oidNumeric, paramsAsn1, tc.input.password);
        const ciphertext = encryptWithParams(tc.input.params, tc.input.password, plainBytes);
        const buf = forge.util.createBuffer(ciphertext);
        cipher.update(buf);
        const ok = cipher.finish();
        assert.strictEqual(ok, true, 'Cipher should finish successfully');
        const decrypted = cipher.output.getBytes();
        assert.strictEqual(decrypted, plainBytes, 'Decrypted bytes must match original plaintext');
      } else {
        assert.throws(() => {
          pbe.getCipherForPBES2(oidNumeric, paramsAsn1, tc.input.password);
        }, tc.errorMessage);
      }
    });
  });
});
